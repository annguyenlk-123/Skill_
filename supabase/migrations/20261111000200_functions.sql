-- Skill-Barter — Phase 1 business logic
-- Every credit / booking state change happens inside one of these SECURITY DEFINER
-- functions, so each operation is a single atomic database transaction.
-- Clients have NO direct write access to bookings, credit_accounts,
-- credit_transactions or reviews (see 000300_rls.sql).
--
-- Error contract: functions raise short machine-readable codes (e.g. INSUFFICIENT_CREDITS)
-- which the app maps to Vietnamese messages in src/lib/errors.ts.

-- ---------------------------------------------------------------------------
-- Private helpers (schema "private" is not exposed through the Data API)
-- ---------------------------------------------------------------------------
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger skill_listings_touch before update on public.skill_listings
  for each row execute function private.touch_updated_at();
create trigger bookings_touch before update on public.bookings
  for each row execute function private.touch_updated_at();

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin' and not p.is_suspended
  );
$$;

create or replace function private.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and not p.is_suspended
  );
$$;

-- Returns the caller's id, or raises if anonymous / suspended.
create or replace function private.require_user()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_suspended boolean;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;
  select p.is_suspended into v_suspended from public.profiles p where p.id = v_uid;
  if not found then
    raise exception 'NOT_AUTHENTICATED';
  end if;
  if v_suspended then
    raise exception 'ACCOUNT_SUSPENDED';
  end if;
  return v_uid;
end;
$$;

create or replace function private.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
begin
  if not private.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  return v_uid;
end;
$$;

create or replace function private.clean_tags(p_value jsonb)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(tag), '{}')
  from (
    select distinct left(btrim(elem), 40) as tag
    from jsonb_array_elements_text(
      case when jsonb_typeof(p_value) = 'array' then p_value else '[]'::jsonb end
    ) as elem
    where char_length(btrim(elem)) > 0
    limit 12
  ) t;
$$;

create or replace function private.notify(p_user uuid, p_title text, p_body text, p_link text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, title, body, link)
  values (p_user, p_title, p_body, p_link);
$$;

-- The single place where balances change. Updates the account (row lock) and
-- appends the ledger entry in the same statement sequence.
create or replace function private.apply_credit(
  p_user uuid,
  p_type public.credit_tx_type,
  p_amount int,
  p_reserved_delta int,
  p_booking uuid,
  p_description text,
  p_earned int default 0,
  p_spent int default 0,
  p_actor uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_available int;
  v_reserved int;
begin
  update public.credit_accounts a
     set available = a.available + p_amount,
         reserved = a.reserved + p_reserved_delta,
         total_earned = a.total_earned + p_earned,
         total_spent = a.total_spent + p_spent,
         updated_at = now()
   where a.user_id = p_user
  returning a.available, a.reserved into v_available, v_reserved;

  if not found then
    raise exception 'ACCOUNT_NOT_FOUND';
  end if;

  insert into public.credit_transactions
    (user_id, type, amount, reserved_delta, available_after, reserved_after, booking_id, description, created_by)
  values
    (p_user, p_type, p_amount, p_reserved_delta, v_available, v_reserved, p_booking, p_description, p_actor);
end;
$$;

-- Caller MUST hold a row lock on the booking.
create or replace function private.refund_booking(p_booking_id uuid, p_description text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings%rowtype;
begin
  select * into b from public.bookings where id = p_booking_id;
  if b.credit_state not in ('reserved', 'held') then
    raise exception 'CREDITS_ALREADY_SETTLED';
  end if;
  perform private.apply_credit(b.learner_id, 'booking_refund', b.credits, -b.credits, b.id, p_description);
  update public.bookings set credit_state = 'refunded' where id = b.id;
end;
$$;

-- Caller MUST hold a row lock on the booking.
create or replace function private.pay_teacher(
  p_booking_id uuid,
  p_learner_type public.credit_tx_type,
  p_teacher_type public.credit_tx_type,
  p_learner_description text,
  p_teacher_description text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings%rowtype;
begin
  select * into b from public.bookings where id = p_booking_id;
  if b.credit_state not in ('reserved', 'held') then
    raise exception 'CREDITS_ALREADY_SETTLED';
  end if;
  perform private.apply_credit(
    b.learner_id, p_learner_type, 0, -b.credits, b.id, p_learner_description, 0, b.credits);
  perform private.apply_credit(
    b.teacher_id, p_teacher_type, b.credits, 0, b.id, p_teacher_description, b.credits, 0);
  update public.bookings set credit_state = 'paid_to_teacher' where id = b.id;
end;
$$;

create or replace function private.free_slot(p_slot_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.availability_slots
     set is_booked = false
   where id = p_slot_id and starts_at > now();
$$;

-- ---------------------------------------------------------------------------
-- New user bootstrap: profile + credit account + 2 trial credits (exactly once)
-- ---------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text;
  v_university uuid;
  v_year smallint;
begin
  -- raw_user_meta_data is user-controlled: only whitelisted, sanitised fields are
  -- copied. Role is never read from it.
  v_name := left(btrim(coalesce(meta ->> 'full_name', '')), 80);
  if char_length(v_name) < 2 then
    v_name := 'Thành viên mới';
  end if;

  begin
    v_university := (meta ->> 'university_id')::uuid;
    if not exists (select 1 from public.universities u where u.id = v_university) then
      v_university := null;
    end if;
  exception when others then
    v_university := null;
  end;

  begin
    v_year := (meta ->> 'year_of_study')::smallint;
    if v_year not between 1 and 7 then
      v_year := null;
    end if;
  exception when others then
    v_year := null;
  end;

  insert into public.profiles
    (id, full_name, university_id, major, year_of_study, interests, skills_to_teach, skills_to_learn)
  values (
    new.id,
    v_name,
    v_university,
    nullif(left(btrim(coalesce(meta ->> 'major', '')), 120), ''),
    v_year,
    private.clean_tags(meta -> 'interests'),
    private.clean_tags(meta -> 'skills_to_teach'),
    private.clean_tags(meta -> 'skills_to_learn')
  );

  insert into public.credit_accounts (user_id) values (new.id);

  perform private.apply_credit(
    new.id, 'signup_bonus', 2, 0, null, 'Tặng 2 giờ kỹ năng chào mừng thành viên mới');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Availability slots: derive ends_at, forbid past slots, keep teacher in sync
-- ---------------------------------------------------------------------------
create or replace function private.prepare_slot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_teacher uuid;
begin
  select l.teacher_id into v_teacher from public.skill_listings l where l.id = new.listing_id;
  if v_teacher is null or v_teacher <> new.teacher_id then
    raise exception 'LISTING_NOT_FOUND';
  end if;
  if new.starts_at <= now() then
    raise exception 'SLOT_IN_PAST';
  end if;
  if new.starts_at > now() + interval '90 days' then
    raise exception 'SLOT_TOO_FAR';
  end if;
  new.ends_at := new.starts_at + make_interval(hours => new.duration_hours);
  new.is_booked := false;
  return new;
end;
$$;

create trigger availability_slots_prepare
  before insert on public.availability_slots
  for each row execute function private.prepare_slot();

-- ---------------------------------------------------------------------------
-- Booking workflow (public RPCs)
-- ---------------------------------------------------------------------------

-- Learner books a slot: checks balance, reserves credits, creates a pending booking.
create or replace function public.create_booking(p_slot_id uuid, p_note text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_slot public.availability_slots%rowtype;
  v_listing public.skill_listings%rowtype;
  v_available int;
  v_booking_id uuid;
  v_teacher_suspended boolean;
begin
  select * into v_slot from public.availability_slots where id = p_slot_id for update;
  if not found then
    raise exception 'SLOT_NOT_FOUND';
  end if;
  if v_slot.is_booked then
    raise exception 'SLOT_TAKEN';
  end if;
  if v_slot.starts_at <= now() then
    raise exception 'SLOT_IN_PAST';
  end if;

  select * into v_listing from public.skill_listings where id = v_slot.listing_id;
  select p.is_suspended into v_teacher_suspended from public.profiles p where p.id = v_listing.teacher_id;
  if v_listing.status <> 'published' or coalesce(v_teacher_suspended, true) then
    raise exception 'LISTING_UNAVAILABLE';
  end if;
  if v_listing.teacher_id = v_uid then
    raise exception 'CANNOT_BOOK_OWN_LISTING';
  end if;

  -- The learner must not be teaching someone else at that time.
  if exists (
    select 1 from public.bookings b
    where b.teacher_id = v_uid
      and b.status in ('pending', 'confirmed')
      and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(v_slot.starts_at, v_slot.ends_at, '[)')
  ) then
    raise exception 'TIME_CONFLICT';
  end if;

  -- Lock the wallet row so concurrent bookings cannot double-spend.
  select a.available into v_available
    from public.credit_accounts a where a.user_id = v_uid for update;
  if v_available is null then
    raise exception 'ACCOUNT_NOT_FOUND';
  end if;
  if v_available < v_slot.duration_hours then
    raise exception 'INSUFFICIENT_CREDITS';
  end if;

  begin
    insert into public.bookings
      (listing_id, slot_id, teacher_id, learner_id, starts_at, ends_at, duration_hours, credits, learner_note)
    values
      (v_listing.id, v_slot.id, v_listing.teacher_id, v_uid, v_slot.starts_at, v_slot.ends_at,
       v_slot.duration_hours, v_slot.duration_hours, nullif(left(btrim(coalesce(p_note, '')), 500), ''))
    returning id into v_booking_id;
  exception
    when exclusion_violation then raise exception 'TIME_CONFLICT';
    when unique_violation then raise exception 'SLOT_TAKEN';
  end;

  update public.availability_slots set is_booked = true where id = v_slot.id;

  perform private.apply_credit(
    v_uid, 'booking_reserve', -v_slot.duration_hours, v_slot.duration_hours, v_booking_id,
    'Giữ chỗ giờ kỹ năng cho buổi học: ' || v_listing.title);

  perform private.notify(
    v_listing.teacher_id, 'Yêu cầu đặt lịch mới',
    'Có bạn muốn học "' || v_listing.title || '". Hãy xác nhận hoặc từ chối.',
    '/sessions/' || v_booking_id);

  return v_booking_id;
end;
$$;

-- Teacher accepts or rejects a pending booking.
create or replace function public.respond_to_booking(
  p_booking_id uuid,
  p_accept boolean,
  p_meeting_link text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.bookings%rowtype;
  v_link text := nullif(btrim(coalesce(p_meeting_link, '')), '');
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or b.teacher_id <> v_uid then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if b.status <> 'pending' then
    raise exception 'INVALID_STATUS';
  end if;

  if p_accept then
    if b.starts_at <= now() then
      raise exception 'SLOT_IN_PAST';
    end if;
    if v_link is not null and (v_link !~* '^https://' or char_length(v_link) > 500) then
      raise exception 'INVALID_LINK';
    end if;
    update public.bookings set status = 'confirmed', meeting_link = v_link where id = b.id;
    perform private.notify(
      b.learner_id, 'Buổi học đã được xác nhận',
      'Người dạy đã nhận lời. Xem chi tiết buổi học của bạn.', '/sessions/' || b.id);
  else
    update public.bookings
       set status = 'cancelled', cancelled_at = now(), cancelled_by = v_uid,
           cancel_reason = 'teacher_rejected'
     where id = b.id;
    perform private.refund_booking(b.id, 'Hoàn giờ kỹ năng: người dạy từ chối yêu cầu');
    perform private.free_slot(b.slot_id);
    perform private.notify(
      b.learner_id, 'Yêu cầu đặt lịch bị từ chối',
      'Giờ kỹ năng đã được hoàn lại đầy đủ vào ví của bạn.', '/sessions/' || b.id);
  end if;
end;
$$;

-- Teacher sets / updates the meeting link of a confirmed booking.
create or replace function public.set_meeting_link(p_booking_id uuid, p_meeting_link text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.bookings%rowtype;
  v_link text := nullif(btrim(coalesce(p_meeting_link, '')), '');
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or b.teacher_id <> v_uid then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if b.status <> 'confirmed' then
    raise exception 'INVALID_STATUS';
  end if;
  if v_link is not null and (v_link !~* '^https://' or char_length(v_link) > 500) then
    raise exception 'INVALID_LINK';
  end if;
  update public.bookings set meeting_link = v_link where id = b.id;
end;
$$;

-- Cancellation policy (Phase 1, approved):
--   * teacher rejects / cancels at any time before the session  -> 100% refund
--   * learner cancels a still-pending request                   -> 100% refund
--   * learner cancels >= 12h before a confirmed session         -> 100% refund
--   * learner cancels  < 12h before a confirmed session         -> NO automatic refund;
--     credits are held, learner may appeal (open_dispute), otherwise the teacher
--     may claim them after 72h (settle_late_cancellation).
-- Returns 'refunded' or 'held'.
create or replace function public.cancel_booking(p_booking_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.bookings%rowtype;
  v_reason public.cancel_reason;
  v_refund boolean;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or v_uid not in (b.teacher_id, b.learner_id) then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if b.status not in ('pending', 'confirmed') then
    raise exception 'INVALID_STATUS';
  end if;
  if b.status = 'confirmed' and now() >= b.starts_at then
    raise exception 'SESSION_ALREADY_STARTED';
  end if;

  if v_uid = b.teacher_id then
    v_reason := case when b.status = 'pending' then 'teacher_rejected' else 'teacher_cancelled' end;
    v_refund := true;
  elsif b.status = 'pending' or b.starts_at - now() >= interval '12 hours' then
    v_reason := 'learner_cancelled';
    v_refund := true;
  else
    v_reason := 'learner_late_cancelled';
    v_refund := false;
  end if;

  update public.bookings
     set status = 'cancelled', cancelled_at = now(), cancelled_by = v_uid,
         cancel_reason = v_reason, mutual_cancel_requested_by = null
   where id = b.id;

  if v_refund then
    perform private.refund_booking(
      b.id,
      case when v_uid = b.teacher_id
        then 'Hoàn giờ kỹ năng: người dạy hủy buổi học'
        else 'Hoàn giờ kỹ năng: hủy trước giờ học ít nhất 12 tiếng' end);
  else
    update public.bookings set credit_state = 'held' where id = b.id;
  end if;

  perform private.free_slot(b.slot_id);

  perform private.notify(
    case when v_uid = b.teacher_id then b.learner_id else b.teacher_id end,
    'Buổi học đã bị hủy',
    case
      when v_uid = b.teacher_id then 'Người dạy đã hủy buổi học. Giờ kỹ năng đã được hoàn lại đầy đủ.'
      when v_refund then 'Người học đã hủy buổi học.'
      else 'Người học hủy sát giờ (dưới 12 tiếng). Giờ kỹ năng đang được tạm giữ.'
    end,
    '/sessions/' || b.id);

  return case when v_refund then 'refunded' else 'held' end;
end;
$$;

-- Mutual cancellation of a confirmed booking: the first call records the request,
-- the other party's call completes it with a 100% refund.
-- Returns 'requested' or 'cancelled'.
create or replace function public.request_mutual_cancel(p_booking_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.bookings%rowtype;
  v_other uuid;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or v_uid not in (b.teacher_id, b.learner_id) then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if b.status <> 'confirmed' then
    raise exception 'INVALID_STATUS';
  end if;
  v_other := case when v_uid = b.teacher_id then b.learner_id else b.teacher_id end;

  if b.mutual_cancel_requested_by is null then
    update public.bookings set mutual_cancel_requested_by = v_uid where id = b.id;
    perform private.notify(
      v_other, 'Đề nghị hủy buổi học',
      'Đối phương đề nghị cùng hủy buổi học. Nếu bạn đồng ý, giờ kỹ năng được hoàn 100% cho người học.',
      '/sessions/' || b.id);
    return 'requested';
  end if;

  if b.mutual_cancel_requested_by = v_uid then
    raise exception 'ALREADY_REQUESTED';
  end if;

  update public.bookings
     set status = 'cancelled', cancelled_at = now(), cancelled_by = v_uid,
         cancel_reason = 'mutual', mutual_cancel_requested_by = null
   where id = b.id;
  perform private.refund_booking(b.id, 'Hoàn giờ kỹ năng: hai bên đồng ý hủy buổi học');
  perform private.free_slot(b.slot_id);
  perform private.notify(
    v_other, 'Buổi học đã được hủy theo thỏa thuận',
    'Hai bên đã đồng ý hủy. Giờ kỹ năng được hoàn 100% cho người học.', '/sessions/' || b.id);
  return 'cancelled';
end;
$$;

create or replace function public.decline_mutual_cancel(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.bookings%rowtype;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or v_uid not in (b.teacher_id, b.learner_id) then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if b.status <> 'confirmed' or b.mutual_cancel_requested_by is null then
    raise exception 'INVALID_STATUS';
  end if;
  update public.bookings set mutual_cancel_requested_by = null where id = b.id;
  if b.mutual_cancel_requested_by <> v_uid then
    perform private.notify(
      b.mutual_cancel_requested_by, 'Đề nghị hủy không được chấp nhận',
      'Buổi học vẫn diễn ra theo lịch.', '/sessions/' || b.id);
  end if;
end;
$$;

-- Each party confirms the session took place. When both have confirmed, the
-- credits move from the learner's reserve to the teacher — exactly once.
-- Returns 'waiting' or 'completed'.
create or replace function public.confirm_completion(p_booking_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.bookings%rowtype;
  v_title text;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or v_uid not in (b.teacher_id, b.learner_id) then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if b.status <> 'confirmed' then
    raise exception 'INVALID_STATUS';
  end if;
  if now() < b.starts_at then
    raise exception 'SESSION_NOT_STARTED';
  end if;

  if v_uid = b.teacher_id then
    b.teacher_confirmed_at := coalesce(b.teacher_confirmed_at, now());
  else
    b.learner_confirmed_at := coalesce(b.learner_confirmed_at, now());
  end if;

  update public.bookings
     set teacher_confirmed_at = b.teacher_confirmed_at,
         learner_confirmed_at = b.learner_confirmed_at
   where id = b.id;

  if b.teacher_confirmed_at is null or b.learner_confirmed_at is null then
    perform private.notify(
      case when v_uid = b.teacher_id then b.learner_id else b.teacher_id end,
      'Xác nhận hoàn thành buổi học',
      'Đối phương đã xác nhận buổi học hoàn thành. Hãy xác nhận để kết thúc giao dịch.',
      '/sessions/' || b.id);
    return 'waiting';
  end if;

  select l.title into v_title from public.skill_listings l where l.id = b.listing_id;

  update public.bookings set status = 'completed', completed_at = now() where id = b.id;
  perform private.pay_teacher(
    b.id, 'learning_expense', 'teaching_reward',
    'Chi giờ kỹ năng cho buổi học: ' || v_title,
    'Nhận giờ kỹ năng từ buổi dạy: ' || v_title);

  perform private.notify(b.teacher_id, 'Buổi dạy hoàn thành',
    'Bạn nhận được ' || b.credits || ' giờ kỹ năng. Đừng quên đánh giá người học.', '/sessions/' || b.id);
  perform private.notify(b.learner_id, 'Buổi học hoàn thành',
    'Hãy để lại đánh giá cho người dạy nhé.', '/sessions/' || b.id);
  return 'completed';
end;
$$;

-- Dispute a confirmed session (after it started) or appeal a late cancellation.
create or replace function public.open_dispute(
  p_booking_id uuid,
  p_reason public.report_reason,
  p_details text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.bookings%rowtype;
  v_reason public.report_reason := p_reason;
  v_details text := btrim(coalesce(p_details, ''));
  v_other uuid;
  v_report_id uuid;
begin
  if char_length(v_details) not between 10 and 2000 then
    raise exception 'INVALID_DETAILS';
  end if;

  select * into b from public.bookings where id = p_booking_id for update;
  if not found or v_uid not in (b.teacher_id, b.learner_id) then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  v_other := case when v_uid = b.teacher_id then b.learner_id else b.teacher_id end;

  if b.status = 'confirmed' and now() >= b.starts_at then
    if v_reason = 'late_cancel_appeal' then
      v_reason := 'other';
    end if;
    update public.bookings set status = 'disputed' where id = b.id;
  elsif b.status = 'cancelled' and b.credit_state = 'held' and v_uid = b.learner_id then
    v_reason := 'late_cancel_appeal';
  else
    raise exception 'INVALID_STATUS';
  end if;

  begin
    insert into public.reports (reporter_id, booking_id, listing_id, reported_user_id, reason, details)
    values (v_uid, b.id, b.listing_id, v_other, v_reason, v_details)
    returning id into v_report_id;
  exception when unique_violation then
    raise exception 'DISPUTE_ALREADY_OPEN';
  end;

  perform private.notify(
    v_other, 'Có khiếu nại về buổi học',
    'Quản trị viên sẽ xem xét và giải quyết. Giờ kỹ năng liên quan đang được tạm giữ.',
    '/sessions/' || b.id);
  return v_report_id;
end;
$$;

-- Teacher claims held credits of a late cancellation once the 72h appeal window
-- has passed without an open appeal.
create or replace function public.settle_late_cancellation(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.bookings%rowtype;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found or b.teacher_id <> v_uid then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if b.status <> 'cancelled' or b.credit_state <> 'held' then
    raise exception 'INVALID_STATUS';
  end if;
  if b.cancelled_at > now() - interval '72 hours' then
    raise exception 'SETTLEMENT_NOT_READY';
  end if;
  if exists (select 1 from public.reports r where r.booking_id = b.id and r.status = 'open') then
    raise exception 'DISPUTE_ALREADY_OPEN';
  end if;

  perform private.pay_teacher(
    b.id, 'cancellation_fee', 'cancellation_compensation',
    'Mất giờ kỹ năng do hủy buổi học sát giờ (dưới 12 tiếng)',
    'Nhận bù giờ kỹ năng do người học hủy sát giờ');
  perform private.notify(b.learner_id, 'Giờ kỹ năng tạm giữ đã chuyển cho người dạy',
    'Hết thời hạn khiếu nại 72 giờ cho buổi học hủy sát giờ.', '/sessions/' || b.id);
end;
$$;

-- Reviews: only participants of a COMPLETED booking, once each.
create or replace function public.submit_review(p_booking_id uuid, p_rating int, p_comment text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.bookings%rowtype;
  v_review_id uuid;
  v_reviewee uuid;
begin
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'INVALID_RATING';
  end if;
  select * into b from public.bookings where id = p_booking_id;
  if not found or v_uid not in (b.teacher_id, b.learner_id) then
    raise exception 'BOOKING_NOT_FOUND';
  end if;
  if b.status <> 'completed' then
    raise exception 'REVIEW_NOT_ALLOWED';
  end if;
  v_reviewee := case when v_uid = b.learner_id then b.teacher_id else b.learner_id end;

  begin
    insert into public.reviews
      (booking_id, listing_id, reviewer_id, reviewee_id, is_teacher_review, rating, comment)
    values
      (b.id, b.listing_id, v_uid, v_reviewee, v_uid = b.learner_id, p_rating,
       nullif(left(btrim(coalesce(p_comment, '')), 1000), ''))
    returning id into v_review_id;
  exception when unique_violation then
    raise exception 'ALREADY_REVIEWED';
  end;

  perform private.notify(v_reviewee, 'Bạn có đánh giá mới',
    'Một thành viên vừa đánh giá ' || p_rating || '/5 sau buổi học.', '/sessions/' || b.id);
  return v_review_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin RPCs (admin role verified inside the database)
-- ---------------------------------------------------------------------------

-- Resolve a disputed booking or a held late-cancellation.
create or replace function public.admin_resolve_booking(
  p_booking_id uuid,
  p_refund_learner boolean,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  b public.bookings%rowtype;
  v_note text := btrim(coalesce(p_note, ''));
begin
  if char_length(v_note) < 5 then
    raise exception 'INVALID_DETAILS';
  end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'BOOKING_NOT_FOUND';
  end if;

  if b.status = 'disputed' and b.credit_state = 'reserved' then
    if p_refund_learner then
      update public.bookings
         set status = 'cancelled', cancelled_at = now(), cancelled_by = v_admin, cancel_reason = 'admin'
       where id = b.id;
      perform private.refund_booking(b.id, 'Hoàn giờ kỹ năng theo quyết định giải quyết khiếu nại');
    else
      update public.bookings set status = 'completed', completed_at = now() where id = b.id;
      perform private.pay_teacher(
        b.id, 'learning_expense', 'teaching_reward',
        'Chi giờ kỹ năng theo quyết định giải quyết khiếu nại',
        'Nhận giờ kỹ năng theo quyết định giải quyết khiếu nại');
    end if;
  elsif b.status = 'cancelled' and b.credit_state = 'held' then
    if p_refund_learner then
      perform private.refund_booking(b.id, 'Hoàn giờ kỹ năng: khiếu nại hủy sát giờ được chấp nhận');
    else
      perform private.pay_teacher(
        b.id, 'cancellation_fee', 'cancellation_compensation',
        'Mất giờ kỹ năng do hủy buổi học sát giờ (dưới 12 tiếng)',
        'Nhận bù giờ kỹ năng do người học hủy sát giờ');
    end if;
  else
    raise exception 'INVALID_STATUS';
  end if;

  update public.reports
     set status = 'resolved', resolution_note = v_note, resolved_by = v_admin, resolved_at = now()
   where booking_id = b.id and status = 'open';

  perform private.notify(b.learner_id, 'Khiếu nại đã được giải quyết',
    case when p_refund_learner then 'Giờ kỹ năng đã được hoàn lại cho bạn.'
         else 'Giờ kỹ năng đã được chuyển cho người dạy.' end || ' Ghi chú: ' || v_note,
    '/sessions/' || b.id);
  perform private.notify(b.teacher_id, 'Khiếu nại đã được giải quyết',
    case when p_refund_learner then 'Giờ kỹ năng đã được hoàn lại cho người học.'
         else 'Giờ kỹ năng đã được chuyển cho bạn.' end || ' Ghi chú: ' || v_note,
    '/sessions/' || b.id);
end;
$$;

create or replace function public.admin_adjust_credits(p_user_id uuid, p_amount int, p_description text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_available int;
  v_description text := btrim(coalesce(p_description, ''));
begin
  if p_amount is null or p_amount = 0 or abs(p_amount) > 100 then
    raise exception 'INVALID_AMOUNT';
  end if;
  if char_length(v_description) < 5 then
    raise exception 'INVALID_DETAILS';
  end if;
  select a.available into v_available
    from public.credit_accounts a where a.user_id = p_user_id for update;
  if v_available is null then
    raise exception 'ACCOUNT_NOT_FOUND';
  end if;
  if v_available + p_amount < 0 then
    raise exception 'INSUFFICIENT_CREDITS';
  end if;
  perform private.apply_credit(
    p_user_id, 'admin_adjustment', p_amount, 0, null,
    'Điều chỉnh bởi quản trị viên: ' || left(v_description, 200), 0, 0, v_admin);
  perform private.notify(p_user_id, 'Số dư giờ kỹ năng được điều chỉnh',
    'Quản trị viên đã điều chỉnh ' || p_amount || ' giờ kỹ năng. Lý do: ' || left(v_description, 200),
    '/wallet');
end;
$$;

create or replace function public.admin_moderate_listing(
  p_listing_id uuid,
  p_approve boolean,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  l public.skill_listings%rowtype;
begin
  select * into l from public.skill_listings where id = p_listing_id for update;
  if not found then
    raise exception 'LISTING_NOT_FOUND';
  end if;
  update public.skill_listings
     set status = case when p_approve then 'published'::public.listing_status
                       else 'rejected'::public.listing_status end,
         moderation_note = nullif(left(btrim(coalesce(p_note, '')), 500), '')
   where id = l.id;
  perform private.notify(l.teacher_id,
    case when p_approve then 'Bài đăng đã được khôi phục' else 'Bài đăng bị gỡ bởi quản trị viên' end,
    '"' || l.title || '"' || coalesce('. Ghi chú: ' || nullif(btrim(coalesce(p_note, '')), ''), ''),
    '/teach');
end;
$$;

create or replace function public.admin_set_user_suspended(p_user_id uuid, p_suspended boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
begin
  if p_user_id = v_admin then
    raise exception 'FORBIDDEN';
  end if;
  update public.profiles set is_suspended = p_suspended where id = p_user_id;
  if not found then
    raise exception 'ACCOUNT_NOT_FOUND';
  end if;
end;
$$;

-- Resolve / dismiss a report that is NOT tied to a booking's credits.
create or replace function public.admin_close_report(p_report_id uuid, p_dismiss boolean, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  r public.reports%rowtype;
begin
  select * into r from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'REPORT_NOT_FOUND';
  end if;
  if r.status <> 'open' or r.booking_id is not null then
    raise exception 'INVALID_STATUS';
  end if;
  update public.reports
     set status = case when p_dismiss then 'dismissed'::public.report_status
                       else 'resolved'::public.report_status end,
         resolution_note = nullif(left(btrim(coalesce(p_note, '')), 1000), ''),
         resolved_by = v_admin, resolved_at = now()
   where id = r.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Read models (aggregates only — no private rows are exposed)
-- ---------------------------------------------------------------------------
create view public.listing_stats as
select
  l.id as listing_id,
  coalesce(r.avg_rating, 0)::numeric(3, 2) as avg_rating,
  coalesce(r.review_count, 0) as review_count,
  coalesce(b.completed_sessions, 0) as completed_sessions
from public.skill_listings l
left join (
  select listing_id, avg(rating) as avg_rating, count(*)::int as review_count
  from public.reviews where is_teacher_review group by listing_id
) r on r.listing_id = l.id
left join (
  select listing_id, count(*)::int as completed_sessions
  from public.bookings where status = 'completed' group by listing_id
) b on b.listing_id = l.id;

create view public.teacher_stats as
select
  p.id as user_id,
  coalesce(r.avg_rating, 0)::numeric(3, 2) as avg_rating,
  coalesce(r.review_count, 0) as review_count,
  coalesce(b.completed_sessions, 0) as completed_sessions,
  coalesce(b.teaching_hours, 0) as teaching_hours
from public.profiles p
left join (
  select reviewee_id, avg(rating) as avg_rating, count(*)::int as review_count
  from public.reviews where is_teacher_review group by reviewee_id
) r on r.reviewee_id = p.id
left join (
  select teacher_id, count(*)::int as completed_sessions, sum(duration_hours)::int as teaching_hours
  from public.bookings where status = 'completed' group by teacher_id
) b on b.teacher_id = p.id;

-- Flat, filterable/sortable view backing the marketplace. Published listings of
-- active teachers only.
create view public.marketplace_listings as
select
  l.id,
  l.title,
  l.description,
  l.learning_outcomes,
  l.prerequisites,
  l.teaching_method,
  l.experience_level,
  l.format,
  l.location,
  l.credits_per_hour,
  l.created_at,
  l.category_id,
  c.slug as category_slug,
  c.name_vi as category_name,
  c.color as category_color,
  l.teacher_id,
  p.full_name as teacher_name,
  p.avatar_url as teacher_avatar_url,
  p.bio as teacher_bio,
  p.major as teacher_major,
  p.university_id,
  u.name as university_name,
  u.short_name as university_short_name,
  s.avg_rating,
  s.review_count,
  s.completed_sessions,
  coalesce(sl.open_slots, 0) as open_slots,
  sl.next_slot_at
from public.skill_listings l
join public.profiles p on p.id = l.teacher_id and not p.is_suspended
join public.skill_categories c on c.id = l.category_id
left join public.universities u on u.id = p.university_id
join public.listing_stats s on s.listing_id = l.id
left join (
  select listing_id, count(*)::int as open_slots, min(starts_at) as next_slot_at
  from public.availability_slots
  where not is_booked and starts_at > now()
  group by listing_id
) sl on sl.listing_id = l.id
where l.status = 'published';

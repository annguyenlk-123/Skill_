-- =============================================================================
-- Skill-Barter: let users clear their session history and their notifications
--
-- * Session history is HIDDEN per user, never deleted: bookings are referenced by
--   the credit ledger and reviews, so deleting them would break the audit trail.
--   Each participant hides a booking from their own list only; the other
--   participant and admins still see it.
-- * Only finished bookings can be hidden: completed, or cancelled with the
--   credits already settled (a late cancellation still in its appeal window,
--   credit_state = 'held', stays visible).
-- * Notifications belong to their recipient and can be deleted outright.
-- =============================================================================

alter table public.bookings
  add column learner_hidden_at timestamptz,
  add column teacher_hidden_at timestamptz;

-- True when a booking is finished and may leave the user's history list.
create or replace function private.booking_is_finished(b public.bookings)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select b.status = 'completed'
      or (b.status = 'cancelled' and b.credit_state in ('refunded', 'paid_to_teacher'));
$$;

-- Hide one finished booking from the caller's own history.
create or replace function public.hide_booking_from_history(p_booking_id uuid)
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
  if not private.booking_is_finished(b) then
    raise exception 'BOOKING_NOT_FINISHED';
  end if;

  if v_uid = b.learner_id then
    update public.bookings set learner_hidden_at = coalesce(learner_hidden_at, now()) where id = b.id;
  else
    update public.bookings set teacher_hidden_at = coalesce(teacher_hidden_at, now()) where id = b.id;
  end if;
end;
$$;

-- Hide every finished booking in one of the caller's lists.
-- p_role: 'learner' (sessions I learn) or 'teacher' (sessions I teach).
-- Returns how many bookings were hidden.
create or replace function public.clear_booking_history(p_role text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_count int;
begin
  if p_role = 'learner' then
    update public.bookings b set learner_hidden_at = now()
    where b.learner_id = v_uid and b.learner_hidden_at is null and private.booking_is_finished(b);
  elsif p_role = 'teacher' then
    update public.bookings b set teacher_hidden_at = now()
    where b.teacher_id = v_uid and b.teacher_hidden_at is null and private.booking_is_finished(b);
  else
    raise exception 'INVALID_INPUT';
  end if;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function private.booking_is_finished(public.bookings) from public;
revoke all on function public.hide_booking_from_history(uuid) from public, anon;
revoke all on function public.clear_booking_history(text) from public, anon;
grant execute on function public.hide_booking_from_history(uuid) to authenticated;
grant execute on function public.clear_booking_history(text) to authenticated;

-- Notifications: the recipient may delete their own.
grant delete on public.notifications to authenticated;
create policy "users delete own notifications" on public.notifications
  for delete to authenticated
  using (user_id = (select auth.uid()));

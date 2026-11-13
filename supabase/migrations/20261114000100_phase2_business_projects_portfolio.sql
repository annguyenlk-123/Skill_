-- =============================================================================
-- Skill-Barter — Phase 2: business accounts, micro-internship projects,
-- applications and student portfolios.
--
-- Same model as Phase 1:
--   * RLS on every table, explicit least-privilege grants.
--   * Every state change that matters (verification, application decisions,
--     completion, moderation, role changes) happens inside a SECURITY DEFINER
--     function; clients have no direct write access to those columns.
--   * Functions raise short codes that src/lib/errors.ts maps to messages.
--
-- Business accounts stay OUTSIDE the Skill-Credit economy: no signup bonus, no
-- skill listings, no bookings. Payment for projects is arranged off-platform.
-- =============================================================================

create type public.business_status as enum ('draft', 'pending', 'verified', 'rejected');
create type public.project_status as enum ('draft', 'open', 'closed', 'completed', 'removed');
create type public.application_status as enum
  ('pending', 'shortlisted', 'accepted', 'rejected', 'withdrawn', 'completed');
create type public.portfolio_item_kind as enum ('experience', 'project', 'work_sample');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  company_name text not null check (char_length(company_name) between 2 and 120),
  -- Vietnamese tax code: 10 digits, optionally followed by a 3-digit branch code.
  tax_code text check (tax_code is null or tax_code ~ '^[0-9]{10}(-[0-9]{3})?$'),
  website text check (website is null or (char_length(website) <= 200 and website ~ '^https?://')),
  industry text check (industry is null or char_length(industry) <= 80),
  description text check (description is null or char_length(description) <= 1500),
  contact_email text check (contact_email is null or (char_length(contact_email) <= 160 and contact_email like '%_@_%')),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 30),
  status public.business_status not null default 'draft',
  review_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index businesses_status_idx on public.businesses (status, submitted_at);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  category_id uuid references public.skill_categories (id) on delete set null,
  title text not null check (char_length(title) between 8 and 120),
  description text not null check (char_length(description) between 40 and 4000),
  required_skills text[] not null check (cardinality(required_skills) between 1 and 10),
  deliverables text not null check (char_length(deliverables) between 10 and 2000),
  duration_days smallint not null check (duration_days between 1 and 30),
  -- Paid projects only; the amount is informational (payment happens off-platform).
  compensation_vnd int not null check (compensation_vnd between 50000 and 100000000),
  positions smallint not null default 1 check (positions between 1 and 20),
  application_deadline timestamptz not null,
  work_format public.teaching_format not null default 'online',
  location text check (location is null or char_length(location) <= 160),
  status public.project_status not null default 'draft',
  moderation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_business_idx on public.projects (business_id, created_at desc);
create index projects_status_idx on public.projects (status, application_deadline);

create table public.project_applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  cover_note text not null check (char_length(cover_note) between 20 and 1500),
  -- How the business can reach the student (email / phone / Zalo). Only the
  -- student, the project's business and admins can read applications.
  contact text not null check (char_length(contact) between 5 and 160),
  status public.application_status not null default 'pending',
  business_note text check (business_note is null or char_length(business_note) <= 1000),
  decided_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_applications_one_per_student unique (project_id, student_id)
);
create index project_applications_student_idx on public.project_applications (student_id, created_at desc);
create index project_applications_project_idx on public.project_applications (project_id, status);

-- Self-declared portfolio entries (clearly labelled as such in the UI).
create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.portfolio_item_kind not null,
  title text not null check (char_length(title) between 3 and 120),
  organization text check (organization is null or char_length(organization) <= 120),
  period text check (period is null or char_length(period) <= 60),
  description text check (description is null or char_length(description) <= 1000),
  url text check (url is null or (char_length(url) <= 300 and url ~ '^https://')),
  skills text[] not null default '{}' check (cardinality(skills) <= 8),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index portfolio_items_user_idx on public.portfolio_items (user_id, created_at desc);

-- Reports can now target a project.
alter table public.reports
  add column project_id uuid references public.projects (id) on delete cascade;
alter table public.reports drop constraint reports_has_target;
alter table public.reports add constraint reports_has_target
  check (booking_id is not null or listing_id is not null or project_id is not null);

create trigger businesses_touch before update on public.businesses
  for each row execute function private.touch_updated_at();
create trigger projects_touch before update on public.projects
  for each row execute function private.touch_updated_at();
create trigger project_applications_touch before update on public.project_applications
  for each row execute function private.touch_updated_at();
create trigger portfolio_items_touch before update on public.portfolio_items
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Role helpers (used inside RLS policies)
-- ---------------------------------------------------------------------------
create or replace function private.is_business()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'business'
  );
$$;

create or replace function private.owns_business(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.businesses b
    where b.id = p_business_id and b.owner_id = (select auth.uid())
  );
$$;

create or replace function private.owns_verified_business(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.businesses b
    join public.profiles p on p.id = b.owner_id
    where b.id = p_business_id and b.owner_id = (select auth.uid())
      and b.status = 'verified' and p.role = 'business' and not p.is_suspended
  );
$$;

create or replace function private.owns_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.projects pr
    join public.businesses b on b.id = pr.business_id
    where pr.id = p_project_id and b.owner_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------------------
-- Signup: students get the welcome bonus; business accounts do not.
-- The account type is the ONLY role-related value read from user metadata, and
-- only the value 'business' is honoured (never 'admin'). A business can publish
-- nothing until an admin verifies it, so self-selecting it grants no privilege.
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
  v_is_business boolean := (meta ->> 'account_type') = 'business';
  v_company text;
begin
  v_name := left(btrim(coalesce(meta ->> 'full_name', meta ->> 'name', '')), 80);
  if char_length(v_name) < 2 then
    v_name := 'Thành viên mới';
  end if;

  if coalesce(v_is_business, false) then
    insert into public.profiles (id, full_name, role) values (new.id, v_name, 'business');
    insert into public.credit_accounts (user_id) values (new.id);
    v_company := left(btrim(coalesce(meta ->> 'company_name', '')), 120);
    if char_length(v_company) < 2 then
      v_company := 'Doanh nghiệp mới';
    end if;
    insert into public.businesses (owner_id, company_name) values (new.id, v_company);
    return new;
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

-- Business accounts cannot take part in bookings (as learner or teacher).
create or replace function private.forbid_business_bookings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.profiles p
    where p.id in (new.learner_id, new.teacher_id) and p.role = 'business'
  ) then
    raise exception 'STUDENTS_ONLY';
  end if;
  return new;
end;
$$;

create trigger bookings_students_only before insert on public.bookings
  for each row execute function private.forbid_business_bookings();

-- Projects: a deadline in the past cannot be (re)opened; cap self-declared items.
create or replace function private.prepare_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'open'
     and (tg_op = 'INSERT' or old.status <> 'open' or new.application_deadline <> old.application_deadline)
     and new.application_deadline <= now() then
    raise exception 'DEADLINE_IN_PAST';
  end if;
  if new.application_deadline > now() + interval '180 days' then
    raise exception 'DEADLINE_TOO_FAR';
  end if;
  return new;
end;
$$;

create trigger projects_prepare before insert or update on public.projects
  for each row execute function private.prepare_project();

create or replace function private.limit_portfolio_items()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.portfolio_items i where i.user_id = new.user_id) >= 20 then
    raise exception 'TOO_MANY_ITEMS';
  end if;
  return new;
end;
$$;

create trigger portfolio_items_limit before insert on public.portfolio_items
  for each row execute function private.limit_portfolio_items();

-- ---------------------------------------------------------------------------
-- Business registration and verification
-- ---------------------------------------------------------------------------

-- Turns a fresh student account (e.g. created with Google) into a business
-- account. Only allowed while the account has no marketplace activity. Any
-- unused welcome credits are removed so the ledger stays consistent.
create or replace function public.register_business(p_company_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_role public.user_role;
  v_company text := left(btrim(coalesce(p_company_name, '')), 120);
  v_available int;
  v_id uuid;
begin
  select p.role into v_role from public.profiles p where p.id = v_uid for update;
  if v_role <> 'student' then
    raise exception 'BUSINESS_EXISTS';
  end if;
  if char_length(v_company) < 2 then
    raise exception 'INVALID_BUSINESS_DATA';
  end if;
  if exists (select 1 from public.skill_listings l where l.teacher_id = v_uid)
     or exists (select 1 from public.bookings b where v_uid in (b.teacher_id, b.learner_id))
     or exists (select 1 from public.project_applications a where a.student_id = v_uid) then
    raise exception 'ACCOUNT_HAS_ACTIVITY';
  end if;

  select a.available into v_available from public.credit_accounts a where a.user_id = v_uid for update;
  if coalesce(v_available, 0) > 0 then
    perform private.apply_credit(
      v_uid, 'admin_adjustment', -v_available, 0, null,
      'Chuyển sang tài khoản doanh nghiệp: thu hồi giờ kỹ năng chào mừng', 0, 0, v_uid);
  end if;

  update public.profiles
     set role = 'business', skills_to_teach = '{}', skills_to_learn = '{}', interests = '{}'
   where id = v_uid;
  delete from public.portfolio_items where user_id = v_uid;
  insert into public.businesses (owner_id, company_name) values (v_uid, v_company) returning id into v_id;
  return v_id;
end;
$$;

-- The owner's full business row, including the private columns.
create or replace function public.get_my_business()
returns setof public.businesses
language sql
stable
security definer
set search_path = ''
as $$
  select b.* from public.businesses b where b.owner_id = (select auth.uid());
$$;

-- Saves the company profile and sends it for verification. Changing the legal
-- identity (name / tax code) of a verified business requires a new review.
create or replace function public.submit_business_profile(
  p_company_name text,
  p_tax_code text,
  p_website text,
  p_industry text,
  p_description text,
  p_contact_email text,
  p_contact_phone text
)
returns public.business_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  b public.businesses%rowtype;
  v_name text := left(btrim(coalesce(p_company_name, '')), 120);
  v_tax text := btrim(coalesce(p_tax_code, ''));
  v_website text := nullif(left(btrim(coalesce(p_website, '')), 200), '');
  v_industry text := nullif(left(btrim(coalesce(p_industry, '')), 80), '');
  v_description text := left(btrim(coalesce(p_description, '')), 1500);
  v_email text := lower(left(btrim(coalesce(p_contact_email, '')), 160));
  v_phone text := nullif(left(btrim(coalesce(p_contact_phone, '')), 30), '');
  v_status public.business_status;
begin
  select * into b from public.businesses where owner_id = v_uid for update;
  if not found then
    raise exception 'BUSINESS_NOT_FOUND';
  end if;
  if char_length(v_name) < 2
     or v_tax !~ '^[0-9]{10}(-[0-9]{3})?$'
     or v_email not like '%_@_%'
     or char_length(v_description) < 30
     or (v_website is not null and v_website !~ '^https?://') then
    raise exception 'INVALID_BUSINESS_DATA';
  end if;

  v_status := case
    when b.status = 'verified' and b.company_name = v_name and b.tax_code = v_tax then 'verified'
    else 'pending'
  end;

  update public.businesses
     set company_name = v_name, tax_code = v_tax, website = v_website, industry = v_industry,
         description = v_description, contact_email = v_email, contact_phone = v_phone,
         status = v_status,
         submitted_at = case when v_status = 'pending' and b.status <> 'pending' then now() else submitted_at end,
         review_note = case when v_status = 'pending' then null else review_note end
   where id = b.id;

  -- A business that is no longer verified cannot keep recruiting.
  if v_status <> 'verified' then
    update public.projects set status = 'closed' where business_id = b.id and status = 'open';
  end if;
  return v_status;
end;
$$;

create or replace function public.admin_list_businesses()
returns setof public.businesses
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
    select b.* from public.businesses b
    where b.status <> 'draft'
    order by (b.status = 'pending') desc, b.submitted_at desc nulls last
    limit 200;
end;
$$;

create or replace function public.admin_review_business(p_business_id uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  b public.businesses%rowtype;
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 500), '');
begin
  select * into b from public.businesses where id = p_business_id for update;
  if not found then
    raise exception 'BUSINESS_NOT_FOUND';
  end if;
  if b.status = 'draft' then
    raise exception 'INVALID_STATUS';
  end if;

  update public.businesses
     set status = case when p_approve then 'verified'::public.business_status
                       else 'rejected'::public.business_status end,
         review_note = v_note, reviewed_by = v_admin, reviewed_at = now()
   where id = b.id;

  if not p_approve then
    update public.projects set status = 'closed' where business_id = b.id and status = 'open';
  end if;

  perform private.notify(b.owner_id,
    case when p_approve then 'Doanh nghiệp đã được xác minh' else 'Hồ sơ doanh nghiệp chưa được duyệt' end,
    case when p_approve then 'Bạn có thể đăng dự án thực chiến ngay bây giờ.'
         else coalesce('Ghi chú: ' || v_note, 'Hãy kiểm tra lại thông tin và gửi lại hồ sơ.') end,
    '/business/profile');
end;
$$;

-- ---------------------------------------------------------------------------
-- Applications
-- ---------------------------------------------------------------------------
create or replace function public.apply_to_project(p_project_id uuid, p_cover_note text, p_contact text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_role public.user_role;
  pr public.projects%rowtype;
  b public.businesses%rowtype;
  v_note text := left(btrim(coalesce(p_cover_note, '')), 1500);
  v_contact text := left(btrim(coalesce(p_contact, '')), 160);
  v_existing public.project_applications%rowtype;
  v_id uuid;
begin
  select p.role into v_role from public.profiles p where p.id = v_uid;
  if v_role <> 'student' then
    raise exception 'STUDENTS_ONLY';
  end if;
  if char_length(v_note) < 20 or char_length(v_contact) < 5 then
    raise exception 'INVALID_INPUT';
  end if;

  select * into pr from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'PROJECT_NOT_FOUND';
  end if;
  select * into b from public.businesses where id = pr.business_id;
  if pr.status <> 'open' or pr.application_deadline <= now() or b.status <> 'verified' then
    raise exception 'PROJECT_NOT_OPEN';
  end if;

  select * into v_existing from public.project_applications
   where project_id = pr.id and student_id = v_uid for update;
  if found then
    if v_existing.status <> 'withdrawn' then
      raise exception 'ALREADY_APPLIED';
    end if;
    update public.project_applications
       set status = 'pending', cover_note = v_note, contact = v_contact,
           business_note = null, decided_at = null, created_at = now()
     where id = v_existing.id;
    v_id := v_existing.id;
  else
    insert into public.project_applications (project_id, student_id, cover_note, contact)
    values (pr.id, v_uid, v_note, v_contact)
    returning id into v_id;
  end if;

  perform private.notify(b.owner_id, 'Có ứng viên mới',
    'Một sinh viên vừa ứng tuyển dự án "' || pr.title || '".', '/business/projects/' || pr.id);
  return v_id;
end;
$$;

-- p_decision: 'shortlist' | 'accept' | 'reject'. Only the project's business.
create or replace function public.respond_to_application(p_application_id uuid, p_decision text, p_note text default null)
returns public.application_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  v_project_id uuid;
  pr public.projects%rowtype;
  a public.project_applications%rowtype;
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 1000), '');
  v_new public.application_status;
  v_taken int;
begin
  select project_id into v_project_id from public.project_applications where id = p_application_id;
  -- Lock order: project first, then the application (serialises seat counting).
  select * into pr from public.projects where id = v_project_id for update;
  if not found or not exists (
    select 1 from public.businesses b where b.id = pr.business_id and b.owner_id = v_uid
  ) then
    raise exception 'APPLICATION_NOT_FOUND';
  end if;
  select * into a from public.project_applications where id = p_application_id for update;

  if pr.status not in ('open', 'closed') then
    raise exception 'PROJECT_NOT_ACTIVE';
  end if;

  if p_decision = 'shortlist' and a.status = 'pending' then
    v_new := 'shortlisted';
  elsif p_decision = 'accept' and a.status in ('pending', 'shortlisted') then
    select count(*)::int into v_taken from public.project_applications x
     where x.project_id = pr.id and x.status in ('accepted', 'completed');
    if v_taken >= pr.positions then
      raise exception 'NO_POSITIONS_LEFT';
    end if;
    v_new := 'accepted';
  elsif p_decision = 'reject' and a.status in ('pending', 'shortlisted') then
    v_new := 'rejected';
  else
    raise exception 'INVALID_DECISION';
  end if;

  update public.project_applications
     set status = v_new, business_note = coalesce(v_note, business_note), decided_at = now()
   where id = a.id;

  perform private.notify(a.student_id,
    case v_new when 'shortlisted' then 'Bạn đã vào vòng trong'
               when 'accepted' then 'Chúc mừng! Bạn được nhận vào dự án'
               else 'Đơn ứng tuyển chưa được chọn' end,
    'Dự án "' || pr.title || '".' || coalesce(' Lời nhắn: ' || v_note, ''),
    '/internships/applications');
  return v_new;
end;
$$;

create or replace function public.withdraw_application(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  a public.project_applications%rowtype;
  v_owner uuid;
  v_title text;
begin
  select * into a from public.project_applications where id = p_application_id for update;
  if not found or a.student_id <> v_uid then
    raise exception 'APPLICATION_NOT_FOUND';
  end if;
  if a.status not in ('pending', 'shortlisted', 'accepted') then
    raise exception 'INVALID_STATUS';
  end if;
  update public.project_applications set status = 'withdrawn', decided_at = now() where id = a.id;

  select b.owner_id, pr.title into v_owner, v_title
    from public.projects pr join public.businesses b on b.id = pr.business_id
   where pr.id = a.project_id;
  perform private.notify(v_owner, 'Ứng viên đã rút đơn',
    'Một ứng viên đã rút đơn khỏi dự án "' || v_title || '".', '/business/projects/' || a.project_id);
end;
$$;

-- The business confirms an accepted student delivered the work. This is what
-- turns a project into verified experience on the student's portfolio.
create or replace function public.complete_application(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_user();
  a public.project_applications%rowtype;
  pr public.projects%rowtype;
begin
  select * into a from public.project_applications where id = p_application_id for update;
  if found then
    select * into pr from public.projects where id = a.project_id;
  end if;
  if a.id is null or not exists (
    select 1 from public.businesses b where b.id = pr.business_id and b.owner_id = v_uid
  ) then
    raise exception 'APPLICATION_NOT_FOUND';
  end if;
  if a.status <> 'accepted' or pr.status = 'removed' then
    raise exception 'INVALID_STATUS';
  end if;
  update public.project_applications set status = 'completed', completed_at = now() where id = a.id;
  perform private.notify(a.student_id, 'Dự án đã được xác nhận hoàn thành',
    'Dự án "' || pr.title || '" đã được thêm vào hồ sơ năng lực của bạn.', '/portfolio/' || a.student_id);
end;
$$;

-- Contact details of the business, revealed only to a student it accepted.
create or replace function public.application_business_contact(p_application_id uuid)
returns table (contact_email text, contact_phone text)
language sql
stable
security definer
set search_path = ''
as $$
  select b.contact_email, b.contact_phone
  from public.project_applications a
  join public.projects pr on pr.id = a.project_id
  join public.businesses b on b.id = pr.business_id
  where a.id = p_application_id
    and a.student_id = (select auth.uid())
    and a.status in ('accepted', 'completed');
$$;

create or replace function public.admin_moderate_project(p_project_id uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  pr public.projects%rowtype;
  v_owner uuid;
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 500), '');
begin
  select * into pr from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'PROJECT_NOT_FOUND';
  end if;
  -- Restoring puts the project back as 'closed'; the business reopens it itself.
  update public.projects
     set status = case when p_approve then 'closed'::public.project_status
                       else 'removed'::public.project_status end,
         moderation_note = v_note
   where id = pr.id;
  select b.owner_id into v_owner from public.businesses b where b.id = pr.business_id;
  perform private.notify(v_owner,
    case when p_approve then 'Dự án đã được khôi phục' else 'Dự án bị gỡ bởi quản trị viên' end,
    '"' || pr.title || '"' || coalesce('. Ghi chú: ' || v_note, ''),
    '/business/projects/' || pr.id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Portfolio read models: aggregates and completed work only, never raw bookings
-- or applications. The portfolio is public by design (shareable link).
-- ---------------------------------------------------------------------------
create or replace function public.portfolio_summary(p_user uuid)
returns table (
  teaching_hours int, teaching_sessions int, learning_hours int, learning_sessions int,
  avg_rating numeric, review_count int, completed_projects int
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce((select sum(b.duration_hours) from public.bookings b where b.teacher_id = p_user and b.status = 'completed'), 0)::int,
    (select count(*) from public.bookings b where b.teacher_id = p_user and b.status = 'completed')::int,
    coalesce((select sum(b.duration_hours) from public.bookings b where b.learner_id = p_user and b.status = 'completed'), 0)::int,
    (select count(*) from public.bookings b where b.learner_id = p_user and b.status = 'completed')::int,
    coalesce((select avg(r.rating) from public.reviews r where r.reviewee_id = p_user and r.is_teacher_review), 0)::numeric(3, 2),
    (select count(*) from public.reviews r where r.reviewee_id = p_user and r.is_teacher_review)::int,
    (select count(*) from public.project_applications a
       join public.projects pr on pr.id = a.project_id
      where a.student_id = p_user and a.status = 'completed' and pr.status <> 'removed')::int;
$$;

-- Teaching evidence per skill category. A skill is "verified" by a fixed, public
-- rule: >= 3 completed teaching sessions, >= 2 learner reviews, average >= 4.0.
create or replace function public.portfolio_skills(p_user uuid)
returns table (
  category_id uuid, category_slug text, category_name text,
  completed_sessions int, teaching_hours int, avg_rating numeric, review_count int, is_verified boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with taught as (
    select l.category_id, count(*)::int as sessions, sum(b.duration_hours)::int as hours
    from public.bookings b
    join public.skill_listings l on l.id = b.listing_id
    where b.teacher_id = p_user and b.status = 'completed'
    group by l.category_id
  ),
  rated as (
    select l.category_id, avg(r.rating) as rating, count(*)::int as reviews
    from public.reviews r
    join public.skill_listings l on l.id = r.listing_id
    where r.reviewee_id = p_user and r.is_teacher_review
    group by l.category_id
  )
  select c.id, c.slug, c.name_vi, t.sessions, t.hours,
         coalesce(r.rating, 0)::numeric(3, 2), coalesce(r.reviews, 0),
         (t.sessions >= 3 and coalesce(r.reviews, 0) >= 2 and coalesce(r.rating, 0) >= 4.0)
  from taught t
  join public.skill_categories c on c.id = t.category_id
  left join rated r on r.category_id = t.category_id
  order by t.hours desc, c.name_vi;
$$;

create or replace function public.portfolio_projects(p_user uuid)
returns table (
  project_id uuid, title text, company_name text, required_skills text[],
  duration_days smallint, completed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select pr.id, pr.title, b.company_name, pr.required_skills, pr.duration_days, a.completed_at
  from public.project_applications a
  join public.projects pr on pr.id = a.project_id
  join public.businesses b on b.id = pr.business_id
  where a.student_id = p_user and a.status = 'completed' and pr.status <> 'removed'
  order by a.completed_at desc;
$$;

-- Students that businesses (and other members) can discover. security_invoker:
-- RLS of the underlying tables applies to the viewer.
create view public.student_directory
with (security_invoker = true) as
select
  p.id, p.full_name, p.major, p.year_of_study, p.bio, p.university_id,
  u.name as university_name, u.short_name as university_short_name,
  p.skills_to_teach, p.skills_to_learn,
  lower(array_to_string(p.skills_to_teach, ' | ')) as skills_text,
  s.avg_rating, s.review_count, s.completed_sessions, s.teaching_hours
from public.profiles p
join public.teacher_stats s on s.user_id = p.id
left join public.universities u on u.id = p.university_id
where p.role = 'student' and not p.is_suspended;

-- ---------------------------------------------------------------------------
-- RLS and privileges
-- ---------------------------------------------------------------------------
alter table public.businesses enable row level security;
alter table public.projects enable row level security;
alter table public.project_applications enable row level security;
alter table public.portfolio_items enable row level security;

revoke all on public.businesses, public.projects, public.project_applications,
  public.portfolio_items, public.student_directory from anon, authenticated;

-- Businesses: only the public columns are selectable. Tax code, contact details
-- and review notes are reachable only through get_my_business() /
-- admin_list_businesses() / application_business_contact().
grant select (id, owner_id, company_name, website, industry, description, status, created_at)
  on public.businesses to anon, authenticated;
create policy "verified businesses are public" on public.businesses
  for select to anon, authenticated
  using (
    status = 'verified'
    or owner_id = (select auth.uid())
    or (select private.is_admin())
  );

-- Projects: published ones are public; the business writes its own rows.
-- moderation_note is not writable by clients.
grant select on public.projects to anon, authenticated;
grant insert (business_id, category_id, title, description, required_skills, deliverables, duration_days,
              compensation_vnd, positions, application_deadline, work_format, location, status)
  on public.projects to authenticated;
grant update (category_id, title, description, required_skills, deliverables, duration_days,
              compensation_vnd, positions, application_deadline, work_format, location, status)
  on public.projects to authenticated;
create policy "published projects are public" on public.projects
  for select to anon, authenticated
  using (
    status in ('open', 'closed', 'completed')
    or (select private.owns_business(business_id))
    or (select private.is_admin())
  );
create policy "verified businesses create projects" on public.projects
  for insert to authenticated
  with check (
    status in ('draft', 'open')
    and (select private.owns_verified_business(business_id))
  );
-- A project removed by an admin is locked for its owner. Opening requires a
-- verified business; everything else only requires ownership.
create policy "businesses update own projects" on public.projects
  for update to authenticated
  using (status <> 'removed' and (select private.owns_business(business_id)))
  with check (
    (select private.owns_business(business_id))
    and (
      status in ('draft', 'closed', 'completed')
      or (status = 'open' and (select private.owns_verified_business(business_id)))
    )
  );

-- Applications: read-only for clients; all writes go through the functions above.
grant select on public.project_applications to authenticated;
create policy "participants read applications" on public.project_applications
  for select to authenticated
  using (
    student_id = (select auth.uid())
    or (select private.owns_project(project_id))
    or (select private.is_admin())
  );

-- Portfolio items: public read, owner writes (students only).
grant select on public.portfolio_items to anon, authenticated;
grant insert (user_id, kind, title, organization, period, description, url, skills)
  on public.portfolio_items to authenticated;
grant update (kind, title, organization, period, description, url, skills)
  on public.portfolio_items to authenticated;
grant delete on public.portfolio_items to authenticated;
create policy "portfolio items are public" on public.portfolio_items
  for select to anon, authenticated using (true);
create policy "students add own portfolio items" on public.portfolio_items
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_active_user())
    and not (select private.is_business())
  );
create policy "students update own portfolio items" on public.portfolio_items
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "students delete own portfolio items" on public.portfolio_items
  for delete to authenticated
  using (user_id = (select auth.uid()));

grant select on public.student_directory to authenticated;

-- Business accounts cannot publish skill listings.
create policy "businesses cannot create listings" on public.skill_listings
  as restrictive for insert to authenticated
  with check (not (select private.is_business()));

-- Reports about a project.
grant insert (project_id) on public.reports to authenticated;
create policy "users report projects" on public.reports
  for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and project_id is not null
    and listing_id is null
    and booking_id is null
    and reason <> 'late_cancel_appeal'
    and (select private.is_active_user())
  );

-- Function privileges
revoke all on function
  private.is_business(),
  private.owns_business(uuid),
  private.owns_verified_business(uuid),
  private.owns_project(uuid),
  private.forbid_business_bookings(),
  private.prepare_project(),
  private.limit_portfolio_items()
from public, anon, authenticated;
grant execute on function
  private.is_business(),
  private.owns_business(uuid),
  private.owns_verified_business(uuid),
  private.owns_project(uuid)
to anon, authenticated;

revoke all on function
  public.register_business(text),
  public.get_my_business(),
  public.submit_business_profile(text, text, text, text, text, text, text),
  public.admin_list_businesses(),
  public.admin_review_business(uuid, boolean, text),
  public.apply_to_project(uuid, text, text),
  public.respond_to_application(uuid, text, text),
  public.withdraw_application(uuid),
  public.complete_application(uuid),
  public.application_business_contact(uuid),
  public.admin_moderate_project(uuid, boolean, text),
  public.portfolio_summary(uuid),
  public.portfolio_skills(uuid),
  public.portfolio_projects(uuid)
from public, anon, authenticated;
grant execute on function
  public.register_business(text),
  public.get_my_business(),
  public.submit_business_profile(text, text, text, text, text, text, text),
  public.admin_list_businesses(),
  public.admin_review_business(uuid, boolean, text),
  public.apply_to_project(uuid, text, text),
  public.respond_to_application(uuid, text, text),
  public.withdraw_application(uuid),
  public.complete_application(uuid),
  public.application_business_contact(uuid),
  public.admin_moderate_project(uuid, boolean, text)
to authenticated;
grant execute on function
  public.portfolio_summary(uuid),
  public.portfolio_skills(uuid),
  public.portfolio_projects(uuid)
to anon, authenticated;

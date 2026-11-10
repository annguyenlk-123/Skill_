-- Skill-Barter — Phase 1 core schema
-- Tables, enums, constraints and indexes. Functions live in 000200, RLS in 000300.

create extension if not exists btree_gist with schema extensions;

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('student', 'business', 'admin');
create type public.experience_level as enum ('beginner', 'intermediate', 'advanced');
create type public.teaching_format as enum ('online', 'offline', 'hybrid');
create type public.listing_status as enum ('draft', 'published', 'paused', 'rejected', 'archived');
create type public.booking_status as enum ('pending', 'confirmed', 'completed', 'cancelled', 'disputed');
-- Where the learner's credits for a booking currently are.
--   reserved        : held in the learner's reserved balance (booking is live)
--   held            : booking was cancelled late (<12h) by the learner; awaiting appeal / settlement
--   refunded        : returned to the learner
--   paid_to_teacher : transferred to the teacher
create type public.credit_state as enum ('reserved', 'held', 'refunded', 'paid_to_teacher');
create type public.cancel_reason as enum (
  'teacher_rejected',
  'teacher_cancelled',
  'learner_cancelled',
  'learner_late_cancelled',
  'mutual',
  'admin'
);
create type public.credit_tx_type as enum (
  'signup_bonus',
  'booking_reserve',
  'booking_refund',
  'learning_expense',
  'teaching_reward',
  'cancellation_fee',
  'cancellation_compensation',
  'admin_adjustment'
);
create type public.report_reason as enum (
  'no_show',
  'poor_quality',
  'misleading',
  'inappropriate',
  'credit_abuse',
  'late_cancel_appeal',
  'other'
);
create type public.report_status as enum ('open', 'resolved', 'dismissed');

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
create table public.universities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  short_name text,
  city text,
  created_at timestamptz not null default now()
);

create table public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_vi text not null,
  icon text not null default 'sparkles',
  color text not null default 'main',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users, created by trigger)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  role public.user_role not null default 'student',
  university_id uuid references public.universities (id) on delete set null,
  major text check (major is null or char_length(major) <= 120),
  year_of_study smallint check (year_of_study is null or year_of_study between 1 and 7),
  bio text check (bio is null or char_length(bio) <= 600),
  avatar_url text,
  interests text[] not null default '{}',
  skills_to_teach text[] not null default '{}',
  skills_to_learn text[] not null default '{}',
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_tag_limits check (
    cardinality(interests) <= 12
    and cardinality(skills_to_teach) <= 12
    and cardinality(skills_to_learn) <= 12
  )
);
create index profiles_university_idx on public.profiles (university_id);

-- ---------------------------------------------------------------------------
-- Skill listings
-- ---------------------------------------------------------------------------
create table public.skill_listings (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid not null references public.skill_categories (id) on delete restrict,
  title text not null check (char_length(title) between 8 and 100),
  description text not null check (char_length(description) between 40 and 3000),
  learning_outcomes text[] not null default '{}'
    check (cardinality(learning_outcomes) between 1 and 8),
  prerequisites text check (prerequisites is null or char_length(prerequisites) <= 500),
  teaching_method text check (teaching_method is null or char_length(teaching_method) <= 1000),
  experience_level public.experience_level not null default 'beginner',
  format public.teaching_format not null default 'online',
  location text check (location is null or char_length(location) <= 200),
  -- 1 teaching hour = 1 Skill-Credit. Fixed in Phase 1.
  credits_per_hour int not null default 1 check (credits_per_hour = 1),
  status public.listing_status not null default 'draft',
  moderation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint skill_listings_offline_needs_location check (
    format = 'online' or (location is not null and char_length(btrim(location)) > 0)
  )
);
create index skill_listings_teacher_idx on public.skill_listings (teacher_id);
create index skill_listings_browse_idx on public.skill_listings (status, category_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Availability slots (a teacher's bookable time window for one listing)
-- ---------------------------------------------------------------------------
create table public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.skill_listings (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  starts_at timestamptz not null,
  duration_hours smallint not null check (duration_hours in (1, 2, 3)),
  ends_at timestamptz not null,
  is_booked boolean not null default false,
  created_at timestamptz not null default now(),
  constraint availability_slots_ends_matches_duration
    check (ends_at = starts_at + make_interval(hours => duration_hours)),
  -- A teacher cannot offer two overlapping slots (across all of their listings).
  constraint availability_slots_no_teacher_overlap
    exclude using gist (teacher_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
);
create index availability_slots_listing_idx on public.availability_slots (listing_id, starts_at);

-- ---------------------------------------------------------------------------
-- Bookings
-- ---------------------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.skill_listings (id) on delete restrict,
  slot_id uuid not null references public.availability_slots (id) on delete restrict,
  teacher_id uuid not null references public.profiles (id) on delete restrict,
  learner_id uuid not null references public.profiles (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  duration_hours smallint not null check (duration_hours in (1, 2, 3)),
  credits int not null check (credits between 1 and 3),
  status public.booking_status not null default 'pending',
  credit_state public.credit_state not null default 'reserved',
  learner_note text check (learner_note is null or char_length(learner_note) <= 500),
  meeting_link text check (meeting_link is null or char_length(meeting_link) <= 500),
  teacher_confirmed_at timestamptz,
  learner_confirmed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles (id) on delete set null,
  cancel_reason public.cancel_reason,
  mutual_cancel_requested_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_no_self_booking check (teacher_id <> learner_id),
  constraint bookings_credits_match_duration check (credits = duration_hours),
  constraint bookings_time_order check (ends_at > starts_at),
  -- A learner cannot hold two live bookings that overlap in time.
  constraint bookings_no_learner_overlap
    exclude using gist (learner_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
    where (status in ('pending', 'confirmed'))
);
-- Double-booking guard: a slot can only have one booking that is not cancelled.
create unique index bookings_one_live_booking_per_slot
  on public.bookings (slot_id)
  where (status <> 'cancelled');
create index bookings_teacher_idx on public.bookings (teacher_id, starts_at desc);
create index bookings_learner_idx on public.bookings (learner_id, starts_at desc);
create index bookings_status_idx on public.bookings (status);

-- ---------------------------------------------------------------------------
-- Credits: one account per user + append-only ledger
-- ---------------------------------------------------------------------------
create table public.credit_accounts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  available int not null default 0 check (available >= 0),
  reserved int not null default 0 check (reserved >= 0),
  total_earned int not null default 0 check (total_earned >= 0),
  total_spent int not null default 0 check (total_spent >= 0),
  updated_at timestamptz not null default now()
);

create table public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  type public.credit_tx_type not null,
  -- Change applied to the AVAILABLE balance (signed).
  amount int not null,
  -- Change applied to the RESERVED balance (signed).
  reserved_delta int not null default 0,
  available_after int not null check (available_after >= 0),
  reserved_after int not null check (reserved_after >= 0),
  booking_id uuid references public.bookings (id) on delete restrict,
  description text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint credit_transactions_not_noop check (amount <> 0 or reserved_delta <> 0)
);
create index credit_transactions_user_idx on public.credit_transactions (user_id, created_at desc);
create index credit_transactions_booking_idx on public.credit_transactions (booking_id);
-- Idempotency guards enforced by the database itself:
--   * only one signup bonus per user
--   * each (user, type) can occur at most once per booking -> no duplicate rewards/refunds
create unique index credit_transactions_one_signup_bonus
  on public.credit_transactions (user_id)
  where (type = 'signup_bonus');
create unique index credit_transactions_once_per_booking
  on public.credit_transactions (user_id, type, booking_id)
  where (booking_id is not null);

-- ---------------------------------------------------------------------------
-- Reviews
-- ---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  listing_id uuid not null references public.skill_listings (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  reviewee_id uuid not null references public.profiles (id) on delete cascade,
  -- true when the learner reviews the teacher (these count toward listing ratings)
  is_teacher_review boolean not null,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  constraint reviews_one_per_reviewer unique (booking_id, reviewer_id),
  constraint reviews_no_self_review check (reviewer_id <> reviewee_id)
);
create index reviews_listing_idx on public.reviews (listing_id, created_at desc);
create index reviews_reviewee_idx on public.reviews (reviewee_id);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Reports / disputes
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete cascade,
  listing_id uuid references public.skill_listings (id) on delete cascade,
  reported_user_id uuid references public.profiles (id) on delete set null,
  reason public.report_reason not null,
  details text not null check (char_length(details) between 10 and 2000),
  status public.report_status not null default 'open',
  resolution_note text,
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint reports_has_target check (booking_id is not null or listing_id is not null)
);
create index reports_status_idx on public.reports (status, created_at desc);
create index reports_booking_idx on public.reports (booking_id);
-- One open dispute per booking at a time.
create unique index reports_one_open_per_booking
  on public.reports (booking_id)
  where (booking_id is not null and status = 'open');

-- ---------------------------------------------------------------------------
-- Reference data (real institutions / neutral categories — not demo content)
-- ---------------------------------------------------------------------------
insert into public.skill_categories (slug, name_vi, icon, color, sort_order) values
  ('ngoai-ngu', 'Ngoại ngữ', 'languages', 'blue', 1),
  ('lap-trinh', 'Lập trình', 'code', 'lavender', 2),
  ('thiet-ke', 'Thiết kế', 'palette', 'pink', 3),
  ('marketing', 'Marketing', 'megaphone', 'main', 4),
  ('tin-hoc-van-phong', 'Tin học văn phòng', 'table', 'mint', 5),
  ('mon-hoc', 'Môn học đại cương', 'book-open', 'blue', 6),
  ('giao-tiep', 'Giao tiếp & thuyết trình', 'mic', 'pink', 7),
  ('khac', 'Kỹ năng khác', 'sparkles', 'lavender', 8);

insert into public.universities (name, short_name, city) values
  ('Đại học Quốc gia Hà Nội', 'VNU', 'Hà Nội'),
  ('Đại học Bách khoa Hà Nội', 'HUST', 'Hà Nội'),
  ('Đại học Kinh tế Quốc dân', 'NEU', 'Hà Nội'),
  ('Đại học Ngoại thương', 'FTU', 'Hà Nội'),
  ('Đại học Hà Nội', 'HANU', 'Hà Nội'),
  ('Học viện Ngân hàng', 'BA', 'Hà Nội'),
  ('Đại học Thương mại', 'TMU', 'Hà Nội'),
  ('Học viện Công nghệ Bưu chính Viễn thông', 'PTIT', 'Hà Nội'),
  ('Đại học FPT', 'FPTU', 'Hà Nội'),
  ('Đại học Quốc gia TP. Hồ Chí Minh', 'VNU-HCM', 'TP. Hồ Chí Minh'),
  ('Đại học Bách khoa TP. Hồ Chí Minh', 'HCMUT', 'TP. Hồ Chí Minh'),
  ('Đại học Kinh tế TP. Hồ Chí Minh', 'UEH', 'TP. Hồ Chí Minh'),
  ('Đại học Tôn Đức Thắng', 'TDTU', 'TP. Hồ Chí Minh'),
  ('Đại học RMIT Việt Nam', 'RMIT', 'TP. Hồ Chí Minh'),
  ('Đại học Đà Nẵng', 'UDN', 'Đà Nẵng'),
  ('Đại học Huế', 'HU', 'Huế'),
  ('Đại học Cần Thơ', 'CTU', 'Cần Thơ'),
  ('Trường khác', null, null);

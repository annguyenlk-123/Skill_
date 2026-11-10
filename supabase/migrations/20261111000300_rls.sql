-- Skill-Barter — Phase 1 Row Level Security and privileges
--
-- Model:
--   * RLS is enabled on every table.
--   * Privileges are granted explicitly (least privilege); nothing relies on
--     Supabase's default "grant all" to anon/authenticated.
--   * bookings, credit_accounts, credit_transactions and reviews are READ-ONLY for
--     clients. All writes go through the SECURITY DEFINER functions in 000200.

alter table public.universities enable row level security;
alter table public.skill_categories enable row level security;
alter table public.profiles enable row level security;
alter table public.skill_listings enable row level security;
alter table public.availability_slots enable row level security;
alter table public.bookings enable row level security;
alter table public.credit_accounts enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

grant usage on schema public to anon, authenticated;
grant usage on schema private to anon, authenticated;
-- Only the two predicates used inside RLS policies are callable from client roles.
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.is_active_user() to anon, authenticated;

-- Public catalogue (readable without signing in)
grant select on
  public.universities,
  public.skill_categories,
  public.profiles,
  public.skill_listings,
  public.availability_slots,
  public.reviews,
  public.listing_stats,
  public.teacher_stats,
  public.marketplace_listings
to anon, authenticated;

-- Private data (row access further limited by RLS)
grant select on
  public.bookings,
  public.credit_accounts,
  public.credit_transactions,
  public.notifications,
  public.reports
to authenticated;

-- Column-level write privileges: role, is_suspended, moderation fields, balances
-- and booking state are deliberately absent.
grant update (full_name, university_id, major, year_of_study, bio, interests, skills_to_teach, skills_to_learn)
  on public.profiles to authenticated;

grant insert (teacher_id, category_id, title, description, learning_outcomes, prerequisites,
              teaching_method, experience_level, format, location, status)
  on public.skill_listings to authenticated;
grant update (category_id, title, description, learning_outcomes, prerequisites,
              teaching_method, experience_level, format, location, status)
  on public.skill_listings to authenticated;

grant insert (listing_id, teacher_id, starts_at, duration_hours)
  on public.availability_slots to authenticated;
grant delete on public.availability_slots to authenticated;

grant update (read_at) on public.notifications to authenticated;

grant insert (reporter_id, listing_id, reported_user_id, reason, details)
  on public.reports to authenticated;

-- RPCs
grant execute on function public.create_booking(uuid, text) to authenticated;
grant execute on function public.respond_to_booking(uuid, boolean, text) to authenticated;
grant execute on function public.set_meeting_link(uuid, text) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.request_mutual_cancel(uuid) to authenticated;
grant execute on function public.decline_mutual_cancel(uuid) to authenticated;
grant execute on function public.confirm_completion(uuid) to authenticated;
grant execute on function public.open_dispute(uuid, public.report_reason, text) to authenticated;
grant execute on function public.settle_late_cancellation(uuid) to authenticated;
grant execute on function public.submit_review(uuid, int, text) to authenticated;
grant execute on function public.admin_resolve_booking(uuid, boolean, text) to authenticated;
grant execute on function public.admin_adjust_credits(uuid, int, text) to authenticated;
grant execute on function public.admin_moderate_listing(uuid, boolean, text) to authenticated;
grant execute on function public.admin_set_user_suspended(uuid, boolean) to authenticated;
grant execute on function public.admin_close_report(uuid, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------

-- Reference data
create policy "universities are public" on public.universities
  for select to anon, authenticated using (true);
create policy "categories are public" on public.skill_categories
  for select to anon, authenticated using (true);

-- Profiles: public read (no email or private data is stored here), self update.
create policy "profiles are public" on public.profiles
  for select to anon, authenticated using (true);
create policy "users update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Listings
create policy "published listings are public" on public.skill_listings
  for select to anon, authenticated
  using (
    status = 'published'
    or teacher_id = (select auth.uid())
    or (select private.is_admin())
  );
create policy "teachers create own listings" on public.skill_listings
  for insert to authenticated
  with check (
    teacher_id = (select auth.uid())
    and status in ('draft', 'published', 'paused')
    and (select private.is_active_user())
  );
-- A listing removed by an admin ('rejected') is locked for its owner; only an
-- admin can restore it (admin_moderate_listing).
create policy "teachers update own listings" on public.skill_listings
  for update to authenticated
  using (
    teacher_id = (select auth.uid())
    and status <> 'rejected'
    and (select private.is_active_user())
  )
  with check (
    teacher_id = (select auth.uid())
    and status in ('draft', 'published', 'paused', 'archived')
  );

-- Availability slots
create policy "slots are public" on public.availability_slots
  for select to anon, authenticated using (true);
create policy "teachers add own slots" on public.availability_slots
  for insert to authenticated
  with check (teacher_id = (select auth.uid()) and (select private.is_active_user()));
create policy "teachers remove own free slots" on public.availability_slots
  for delete to authenticated
  using (teacher_id = (select auth.uid()) and not is_booked);

-- Bookings: participants and admins can read; nobody writes directly.
create policy "participants read bookings" on public.bookings
  for select to authenticated
  using (
    teacher_id = (select auth.uid())
    or learner_id = (select auth.uid())
    or (select private.is_admin())
  );

-- Credits: owner and admins can read; nobody writes directly.
create policy "owners read credit account" on public.credit_accounts
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "owners read credit transactions" on public.credit_transactions
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- Reviews: public read; written only through submit_review().
create policy "reviews are public" on public.reviews
  for select to anon, authenticated using (true);

-- Notifications
create policy "users read own notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users mark own notifications read" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Reports: reporter and admins can read. Direct inserts are limited to listing
-- reports; booking disputes go through open_dispute().
create policy "reporters read own reports" on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.is_admin()));
create policy "users report listings" on public.reports
  for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and listing_id is not null
    and reason <> 'late_cancel_appeal'
    and (select private.is_active_user())
  );

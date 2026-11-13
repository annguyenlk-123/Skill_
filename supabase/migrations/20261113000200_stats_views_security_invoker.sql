-- =============================================================================
-- Skill-Barter: make the public stats views work with security_invoker = true
--
-- Supabase's Security Advisor recommends security_invoker views. With it on,
-- listing_stats / teacher_stats / marketplace_listings run with the VIEWER's
-- privileges, and anonymous visitors (and most signed-in users) may not read
-- public.bookings — so the marketplace failed with "permission denied for
-- table bookings" and completion counts were wrong for signed-in users.
--
-- Fix: the only thing the views need from bookings is an aggregate (completed
-- sessions and hours per listing / teacher). That aggregate now comes from a
-- SECURITY DEFINER function that returns counts only, never booking rows. The
-- views themselves stay security_invoker, so RLS on every other table applies.
-- =============================================================================

create or replace function private.completed_booking_totals()
returns table (listing_id uuid, teacher_id uuid, completed_sessions int, teaching_hours int)
language sql
stable
security definer
set search_path = ''
as $$
  select b.listing_id, b.teacher_id, count(*)::int, sum(b.duration_hours)::int
  from public.bookings b
  where b.status = 'completed'
  group by b.listing_id, b.teacher_id;
$$;

revoke all on function private.completed_booking_totals() from public;
grant execute on function private.completed_booking_totals() to anon, authenticated;

create or replace view public.listing_stats
with (security_invoker = true) as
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
  select t.listing_id, sum(t.completed_sessions)::int as completed_sessions
  from private.completed_booking_totals() t group by t.listing_id
) b on b.listing_id = l.id;

create or replace view public.teacher_stats
with (security_invoker = true) as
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
  select t.teacher_id, sum(t.completed_sessions)::int as completed_sessions, sum(t.teaching_hours)::int as teaching_hours
  from private.completed_booking_totals() t group by t.teacher_id
) b on b.teacher_id = p.id;

-- marketplace_listings reads listing_stats (fixed above) plus public tables;
-- only its security_invoker option is set here so a fresh install matches.
alter view public.marketplace_listings set (security_invoker = true);

-- Takes the sample listings off the site, touching only rows made by sample_listings.sql.
-- Samples somebody has booked are archived, not deleted, so that member's session and
-- Cheese history stay intact. (Ask members to cancel pending sample sessions first.)
begin;

update public.skill_listings set status = 'archived'
 where id::text like '5a3b1e01-0000-4000-8000-%';

create temp table unused_samples on commit drop as
select u.id from auth.users u
 where u.id::text like '5a3b1e00-0000-4000-8000-%'
   and u.email like 'sample-%@example.invalid'
   and not exists (select 1 from public.bookings b where b.teacher_id = u.id or b.learner_id = u.id);

-- Only the samples' own sign-up bonus.
delete from public.credit_transactions where user_id in (select id from unused_samples);
delete from auth.users where id in (select id from unused_samples);

commit;

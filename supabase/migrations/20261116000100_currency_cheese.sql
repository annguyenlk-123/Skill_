-- =============================================================================
-- Miceskill: the internal currency is renamed from "Bart" to "Cheese".
-- Only the NAME changes: 1 completed teaching hour = 1 Cheese. No amount,
-- balance or rule changes.
--
-- private.rename_currency (used by the BEFORE INSERT triggers added in
-- 20261115000400_currency_bart.sql) now produces "Cheese". Existing rows that
-- already say "Bart" are rewritten once (text only). Word boundaries (\m \M)
-- keep words such as "Barter" untouched.
-- =============================================================================

create or replace function private.rename_currency(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_text is null then null else
    regexp_replace(
      regexp_replace(
        replace(
          replace(
            replace(normalize(p_text, NFC), normalize('Giờ kỹ năng', NFC), 'Cheese'),
            normalize('giờ kỹ năng', NFC), 'Cheese'),
          normalize('GIỜ KỸ NĂNG', NFC), 'CHEESE'),
        '\mBart\M', 'Cheese', 'g'),
      '\mBART\M', 'CHEESE', 'g')
  end;
$$;

revoke all on function private.rename_currency(text) from public, anon, authenticated;

update public.notifications
   set title = private.rename_currency(title), body = private.rename_currency(body)
 where coalesce(title, '') || ' ' || coalesce(body, '') ~ '\m(Bart|BART)\M';

update public.credit_transactions
   set description = private.rename_currency(description)
 where description ~ '\m(Bart|BART)\M';

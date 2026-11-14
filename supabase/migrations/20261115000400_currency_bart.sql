-- =============================================================================
-- Skill-Barter: the internal currency is now called "Bart" (1 Bart, 2 Bart).
-- Only the NAME changes: 1 completed teaching hour = 1 Bart, exactly as the
-- former "giờ kỹ năng". No amount, balance or rule changes.
--
-- The database functions build notification texts and ledger descriptions
-- with the old wording. Instead of rewriting every function, a BEFORE INSERT
-- trigger renames the currency in those texts, and existing rows are updated
-- once (text only — amounts and balances are untouched).
-- =============================================================================

create or replace function private.rename_currency(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_text is null then null else
    replace(
      replace(
        replace(normalize(p_text, NFC), normalize('Giờ kỹ năng', NFC), 'Bart'),
        normalize('giờ kỹ năng', NFC), 'Bart'),
      normalize('GIỜ KỸ NĂNG', NFC), 'BART')
  end;
$$;

create or replace function private.rename_currency_in_notification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.title := private.rename_currency(new.title);
  new.body := private.rename_currency(new.body);
  return new;
end;
$$;

create or replace function private.rename_currency_in_transaction()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.description := private.rename_currency(new.description);
  return new;
end;
$$;

create trigger notifications_rename_currency before insert on public.notifications
  for each row execute function private.rename_currency_in_notification();
create trigger credit_transactions_rename_currency before insert on public.credit_transactions
  for each row execute function private.rename_currency_in_transaction();

revoke all on function
  private.rename_currency(text),
  private.rename_currency_in_notification(),
  private.rename_currency_in_transaction()
from public, anon, authenticated;

-- Existing rows: same wording everywhere in the app.
update public.notifications
   set title = private.rename_currency(title), body = private.rename_currency(body)
 where normalize(coalesce(title, '') || coalesce(body, ''), NFC) ilike '%' || normalize('giờ kỹ năng', NFC) || '%';

update public.credit_transactions
   set description = private.rename_currency(description)
 where normalize(description, NFC) ilike '%' || normalize('giờ kỹ năng', NFC) || '%';

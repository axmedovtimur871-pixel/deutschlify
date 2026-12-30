-- DEUTSCH KOMPASS · rollback for the profiles.telegram_id draft migration  [DRAFT]
--
-- Reverses supabase/migrations/_drafts/20261230000001_profiles_telegram_id.sql.
-- Idempotent. Dropping the column also drops its index. Run only if you need to undo the change;
-- this permanently removes the Telegram id links (Telegram users would be re-created on next sign-in).

drop index if exists public.profiles_telegram_id_key;

alter table public.profiles
  drop column if exists telegram_id;

-- DEUTSCH KOMPASS · rollback for the profiles.telegram_id migration (20261230153959)
--
-- Reverses supabase/migrations/20261230153959_profiles_telegram_id.sql.
-- Idempotent. Dropping the column also drops its index. Run only if you need to undo the change;
-- this permanently removes the Telegram id links (Telegram users would be re-linked on next sign-in,
-- matched by their deterministic email).

drop index if exists public.profiles_telegram_id_key;

alter table public.profiles
  drop column if exists telegram_id;

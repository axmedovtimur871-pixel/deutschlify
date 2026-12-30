-- DEUTSCH KOMPASS · Telegram Mini App — profiles.telegram_id  [APPLIED 2026-12-30 to project ajrblgdfumbjebdijrhj]
--
-- Additive and idempotent. Adds a nullable telegram_id to the EXISTING public.profiles table so the
-- Telegram Mini App auth bridge (supabase/functions/tg-auth) can find or create the Supabase account
-- that belongs to a Telegram user. Nothing else in profiles changes; user_data is NOT touched.
--
-- public.profiles already exists in production and is intentionally not created by committed migrations
-- (see 20261113000001_examiner_core.sql: "The database already has public.profiles ..."); this file only
-- extends it. Validated on a throwaway Postgres 16 before applying, then applied to production and verified:
-- column present + nullable, partial unique index present, 76 existing rows unchanged (telegram_id NULL),
-- profiles RLS/policies unchanged, user_data untouched.
--
-- Safety:
--   * `add column if not exists` and a guarded unique index make re-runs harmless.
--   * telegram_id is NULLable: existing email/Google accounts are untouched (NULL), and the UNIQUE index
--     ignores NULLs, so many non-Telegram accounts coexist. Each Telegram id maps to exactly one account.
--   * RLS is unchanged. The web client reads its own profile under the existing select policy (auth.uid() = id);
--     tg-auth writes telegram_id with the service role (bypasses RLS), so no new write policy is needed.
--
-- Rollback: supabase/rollback/20261230153959_profiles_telegram_id_down.sql
-- Re-check:  supabase/checks/tg_auth_verify.sql (read-only)

alter table public.profiles
  add column if not exists telegram_id bigint;

create unique index if not exists profiles_telegram_id_key
  on public.profiles (telegram_id)
  where telegram_id is not null;

comment on column public.profiles.telegram_id is
  'Telegram user id for Mini App accounts (NULL for email/Google accounts). Unique when set.';

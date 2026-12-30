-- DEUTSCH KOMPASS · Telegram Mini App — profiles.telegram_id  [DRAFT — do NOT apply to production here]
--
-- Additive and idempotent. Adds a nullable telegram_id to the EXISTING public.profiles table so the
-- Telegram Mini App auth bridge (supabase/functions/tg-auth) can find or create the Supabase account
-- that belongs to a Telegram user. Nothing else in profiles changes; user_data is NOT touched.
--
-- Why a draft, and why in _drafts/ (not in migrations/):
--   * The owner asked not to apply any production migration from this session. The Supabase CLI only
--     reads *.sql placed directly in supabase/migrations/, so keeping this under _drafts/ means it is
--     never auto-applied. To ship it, move it into supabase/migrations/ and run the normal migration flow.
--   * public.profiles already exists in production and is intentionally not created by committed
--     migrations (see 20261113000001_examiner_core.sql: "The database already has public.profiles ...").
--     This file assumes that existing table and only extends it.
--
-- Safety:
--   * `add column if not exists` and a guarded unique index make re-runs harmless.
--   * telegram_id is NULLable: existing email/Google accounts are untouched (NULL), and the UNIQUE index
--     ignores NULLs, so many non-Telegram accounts coexist. Each Telegram id maps to exactly one account.
--   * RLS is unchanged. The web client already reads its own profile under the existing
--     "select own profile" policy (auth.uid() = id); a Telegram user reading their own row works the same.
--     tg-auth writes telegram_id with the service role (bypasses RLS), so no new write policy is needed.
--
-- Pre-apply verification lives in supabase/checks/tg_auth_verify.sql (read-only).

alter table public.profiles
  add column if not exists telegram_id bigint;

create unique index if not exists profiles_telegram_id_key
  on public.profiles (telegram_id)
  where telegram_id is not null;

comment on column public.profiles.telegram_id is
  'Telegram user id for Mini App accounts (NULL for email/Google accounts). Unique when set.';

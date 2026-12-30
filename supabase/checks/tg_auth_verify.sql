-- DEUTSCH KOMPASS · Telegram Mini App — read-only pre/post verification for profiles.telegram_id
-- Safe to run anytime: SELECT only, changes nothing. Used before/after the telegram_id migration
-- (supabase/migrations/20261230153959_profiles_telegram_id.sql, applied 2026-12-30).

-- 1) Does the column exist, and is it the right type / nullable?
select 'profiles.telegram_id column' as check,
       data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles' and column_name = 'telegram_id';

-- 2) Is the partial unique index present?
select 'profiles_telegram_id_key index' as check, indexdef
from pg_indexes
where schemaname = 'public' and tablename = 'profiles' and indexname = 'profiles_telegram_id_key';

-- 3) RLS must still be enabled on profiles (the migration must not change this).
select 'profiles RLS enabled' as check, relrowsecurity
from pg_class where oid = 'public.profiles'::regclass;

-- 4) Sanity: no duplicate telegram_id values (should be 0 rows).
select 'duplicate telegram_id' as check, telegram_id, count(*)
from public.profiles
where telegram_id is not null
group by telegram_id
having count(*) > 1;

-- 5) user_data must be untouched by this work: confirm its RLS + per-user policies still exist.
select 'user_data policies' as check, polname
from pg_policy where polrelid = 'public.user_data'::regclass
order by polname;

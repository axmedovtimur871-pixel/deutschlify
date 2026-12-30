-- LOCAL ONLY. Minimal Supabase-like auth and role shape for the certificate tests (no production data).
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table if not exists public.profiles (id uuid primary key references auth.users(id), full_name text, email text, role text not null default 'student');
-- Local stand-in for the production admin check (its real definition lives outside this repository; verify before applying).
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','super_admin'))
$$;
grant execute on function public.is_admin() to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant select on tables to anon, authenticated;
-- Supabase grants the API roles use of the auth schema and auth.uid(); mirror that for the local test only.
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
-- Supabase API and service roles (local only)
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to service_role;
grant select on all tables in schema public to service_role;

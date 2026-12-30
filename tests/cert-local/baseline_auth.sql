-- LOCAL ONLY. Minimal auth and profile shape for the certificate tests (no production data).
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table if not exists public.profiles (id uuid primary key references auth.users(id), full_name text, email text);
-- Supabase default privileges: the API roles can reach the tables; row-level security decides what they see.
grant select on all tables in schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant select on tables to anon, authenticated;

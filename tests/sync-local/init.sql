-- Local test replica of the user_data structure (no production data). Mirrors Supabase roles and auth.uid().
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role authenticator noinherit login password 'local-test-only';
grant anon, authenticated, service_role to authenticator;
create schema auth;
create table auth.users (id uuid primary key);
grant usage on schema auth to anon, authenticated, service_role;
-- Supabase-compatible auth.uid(): reads the sub claim of the request JWT
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true)::json->>'sub','')::uuid $$;
grant execute on function auth.uid() to anon, authenticated, service_role;
create schema if not exists public;
grant usage on schema public to anon, authenticated, service_role;
-- user_data exactly as it is in production (structure, constraints, RLS, policies, table grants)
create table public.user_data (
  user_id uuid not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_data_pkey primary key (user_id),
  constraint user_data_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade
);
alter table public.user_data enable row level security;
create policy "Users can insert own data" on public.user_data for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can read own data" on public.user_data for select to authenticated using (auth.uid() = user_id);
create policy "Users can update own data" on public.user_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete, truncate, references, trigger on public.user_data to anon, authenticated;

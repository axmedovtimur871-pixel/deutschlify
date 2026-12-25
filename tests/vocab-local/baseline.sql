-- LOCAL ONLY. Recreates the production shape of vocabulary / user_vocabulary as read from the catalog
-- (names, types, nullability, enums, RLS policies). No production data. Used to test the migration.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function public.is_admin() returns boolean language sql stable as $$ select coalesce(current_setting('request.jwt.claim.role', true), '') = 'admin' $$;

create type public.cefr_level as enum ('A1','A2','B1','B2','C1','C2');
create type public.content_status as enum ('draft','published');

create table public.vocabulary (
  id uuid primary key,
  de_word text not null,
  article text,
  plural text,
  pos text,
  uz_meaning text not null,
  example_de text,
  example_uz text,
  level public.cefr_level not null,
  topic text,
  audio_path text,
  status public.content_status not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vocabulary_article_check check (article = any (array['der'::text,'die'::text,'das'::text]))
);
create index vocabulary_level_status_idx on public.vocabulary (level, status);
alter table public.vocabulary enable row level security;
create policy vocab_read on public.vocabulary for select using (status = 'published' or public.is_admin());
create policy vocab_admin on public.vocabulary for all using (public.is_admin()) with check (public.is_admin());

create table public.user_vocabulary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  vocabulary_id uuid not null references public.vocabulary(id) on delete cascade,
  interval_days integer not null default 0,
  ease numeric not null default 2.5,
  next_review_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_vocabulary_user_id_vocabulary_id_key unique (user_id, vocabulary_id)
);
create index user_vocabulary_user_id_next_review_at_idx on public.user_vocabulary (user_id, next_review_at);
alter table public.user_vocabulary enable row level security;
create policy uservocab_own on public.user_vocabulary for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select on public.vocabulary, public.user_vocabulary to anon, authenticated;
grant insert, update, delete on public.user_vocabulary to authenticated;

-- Existing learner progress (must survive the migration unchanged)
insert into public.vocabulary (id, de_word, article, plural, pos, uz_meaning, level, topic, status)
  values ('00000000-0000-4000-8000-000000000001','Haus','das','Häuser','Nomen','uy','A1','Wohnen','published');
insert into public.user_vocabulary (id, user_id, vocabulary_id, interval_days, ease, next_review_at)
  values ('00000000-0000-4000-8000-0000000000aa','00000000-0000-4000-8000-00000000000b','00000000-0000-4000-8000-000000000001',7,2.7,now());

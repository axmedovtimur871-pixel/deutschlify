-- Mein Wortschatz (700 starter entries, 20 topics).
-- ADDITIVE ONLY: no existing column, row, policy or user_vocabulary progress is changed or dropped.
-- Entries are imported separately (supabase/seed/wortschatz_700.sql) and stay status = 'draft'
-- until a German-language editor reviews them (editorial_status = 'EDITORIAL_REVIEW_REQUIRED').
-- Rollback: supabase/rollback/20261225000001_vocabulary_topics_wortschatz_down.sql

-- 1) Topics (shared content, same visibility rule as vocabulary)
create table if not exists public.vocabulary_topics (
  id text primary key,
  title_de text not null,
  title_uz text not null,
  sort_order integer not null,
  target_entries integer not null default 35 check (target_entries > 0),
  status content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.vocabulary_topics enable row level security;

drop policy if exists topics_read on public.vocabulary_topics;
create policy topics_read on public.vocabulary_topics for select
  using (status = 'published' or public.is_admin());

drop policy if exists topics_admin on public.vocabulary_topics;
create policy topics_admin on public.vocabulary_topics for all
  using (public.is_admin()) with check (public.is_admin());

-- 2) Vocabulary: extra columns the dataset needs. Existing columns are reused as-is
--    (de_word = lemma, article, plural, pos, uz_meaning, example_de, example_uz, level, topic, audio_path, status).
alter table public.vocabulary add column if not exists source_key text;
alter table public.vocabulary add column if not exists topic_id text references public.vocabulary_topics(id) on delete set null;
alter table public.vocabulary add column if not exists sort_order integer;
alter table public.vocabulary add column if not exists explanation_de text;
alter table public.vocabulary add column if not exists synonyms_de text;
alter table public.vocabulary add column if not exists word_family text;
alter table public.vocabulary add column if not exists audio_text text;
alter table public.vocabulary add column if not exists editorial_status text not null default 'EDITORIAL_REVIEW_REQUIRED';

-- Stable identity from the dataset (e.g. 'reisen-003'). Partial, so existing rows without a key stay valid.
create unique index if not exists vocabulary_source_key_key on public.vocabulary (source_key) where source_key is not null;
create index if not exists vocabulary_topic_sort_idx on public.vocabulary (topic_id, sort_order);

-- Search and filter support (German lemma, Uzbek translation, synonym; CEFR level; part of speech).
create extension if not exists pg_trgm with schema extensions;
create index if not exists vocabulary_de_word_trgm_idx on public.vocabulary using gin (de_word extensions.gin_trgm_ops);
create index if not exists vocabulary_uz_meaning_trgm_idx on public.vocabulary using gin (uz_meaning extensions.gin_trgm_ops);
create index if not exists vocabulary_pos_idx on public.vocabulary (pos);

-- 3) Articles: the dataset uses NULL for verbs and adjectives (the existing check allows der/die/das only).
--    Nothing to change in the constraint; the seed writes NULL, never ''.

-- 4) user_vocabulary (learner progress) is intentionally NOT altered. Its RLS (own rows only) already applies.

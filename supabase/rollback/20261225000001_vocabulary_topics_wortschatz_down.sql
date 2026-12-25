-- ROLLBACK for 20261225000001_vocabulary_topics_wortschatz.sql
-- Run manually in a maintenance window, after taking a backup. Never run automatically.
-- Safety: aborts if any learner has saved one of the seeded words (their progress must not be deleted silently).
begin;
do $$
begin
  if exists (
    select 1 from public.user_vocabulary uv
    join public.vocabulary v on v.id = uv.vocabulary_id
    where v.source_key is not null
  ) then
    raise exception 'Rollback aborted: learners have saved seeded words. Export user_vocabulary first, then decide.';
  end if;
end $$;

-- Remove only rows the seed created (identified by source_key); pre-existing vocabulary rows are untouched.
delete from public.vocabulary where source_key is not null;

drop index if exists public.vocabulary_pos_idx;
drop index if exists public.vocabulary_uz_meaning_trgm_idx;
drop index if exists public.vocabulary_de_word_trgm_idx;
drop index if exists public.vocabulary_topic_sort_idx;
drop index if exists public.vocabulary_source_key_key;

alter table public.vocabulary drop column if exists editorial_status;
alter table public.vocabulary drop column if exists audio_text;
alter table public.vocabulary drop column if exists word_family;
alter table public.vocabulary drop column if exists synonyms_de;
alter table public.vocabulary drop column if exists explanation_de;
alter table public.vocabulary drop column if exists sort_order;
alter table public.vocabulary drop column if exists topic_id;
alter table public.vocabulary drop column if exists source_key;

drop table if exists public.vocabulary_topics;
commit;

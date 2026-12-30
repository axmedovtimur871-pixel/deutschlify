-- Verb forms and government (Rektion) for curated entries. ADDITIVE: one nullable column.
-- Shape for verbs: {"infinitiv": "...", "praeteritum": "...", "perfekt": "...", "rektion": "..."}; NULL otherwise.
alter table public.vocabulary add column if not exists forms jsonb;
alter table public.vocabulary drop constraint if exists vocabulary_forms_object_check;
alter table public.vocabulary add constraint vocabulary_forms_object_check
  check (forms is null or jsonb_typeof(forms) = 'object');

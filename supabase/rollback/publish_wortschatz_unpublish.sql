-- UNPUBLISH: hides Mein Wortschatz from learners again. Keeps all rows and any learner bookmarks.
begin;
update public.vocabulary set status = 'draft', updated_at = now() where source_key is not null;
update public.vocabulary_topics set status = 'draft', updated_at = now();
commit;

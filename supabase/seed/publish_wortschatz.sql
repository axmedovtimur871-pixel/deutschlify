-- PUBLISH Mein Wortschatz for learners. Run ONLY after the backup and the verification passed.
-- Makes the 20 topics and the seeded entries visible (RLS: learners see status = 'published' only).
-- Guard: aborts unless exactly 20 topics and 700 seeded entries exist.
begin;
do $$ declare nt int; ne int; begin
  select count(*) into nt from public.vocabulary_topics;
  select count(*) into ne from public.vocabulary where source_key is not null;
  if nt <> 20 or ne <> 700 then raise exception 'refusing to publish: topics=% entries=%', nt, ne; end if;
end $$;
update public.vocabulary_topics set status = 'published', updated_at = now();
update public.vocabulary set status = 'published', updated_at = now() where source_key is not null;
commit;

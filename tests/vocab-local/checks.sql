-- LOCAL ONLY. Every check raises on failure, so run.sh stops at the first broken expectation.
do $$ declare n int; begin
  select count(*) into n from public.vocabulary_topics; if n <> 20 then raise exception 'topics=% expected 20', n; end if;
  select count(*) into n from public.vocabulary where source_key is not null; if n <> 700 then raise exception 'seeded entries=% expected 700', n; end if;
  select count(distinct source_key) into n from public.vocabulary where source_key is not null; if n <> 700 then raise exception 'distinct source_key=% expected 700', n; end if;
  select count(*) into n from public.vocabulary where source_key is not null and status <> 'draft'; if n <> 0 then raise exception 'seeded rows not draft: %', n; end if;
  select count(*) into n from public.vocabulary where source_key is not null and editorial_status <> 'EDITORIAL_REVIEW_REQUIRED'; if n <> 0 then raise exception 'editorial status wrong: %', n; end if;
  select count(*) into n from public.vocabulary_topics t where (select count(*) from public.vocabulary v where v.topic_id=t.id) <> t.target_entries; if n <> 0 then raise exception '% topics do not have exactly target_entries', n; end if;
  select count(*) into n from public.vocabulary where source_key is not null and pos <> 'Nomen' and article is not null; if n <> 0 then raise exception 'non-noun with article: %', n; end if;
  select count(*) into n from public.vocabulary where source_key is not null and pos = 'Nomen' and article is null; if n <> 0 then raise exception 'noun without article: %', n; end if;
  -- existing data untouched
  select count(*) into n from public.vocabulary where id='00000000-0000-4000-8000-000000000001' and de_word='Haus' and article='das' and uz_meaning='uy' and status='published' and source_key is null; if n <> 1 then raise exception 'existing vocabulary row changed'; end if;
  select count(*) into n from public.user_vocabulary where id='00000000-0000-4000-8000-0000000000aa' and interval_days=7 and ease=2.7; if n <> 1 then raise exception 'user progress changed or lost'; end if;
  -- stable ids: the same source key always maps to the same uuid
  select count(*) into n from public.vocabulary where source_key='reisen-003' and id='f0117eda-7f3e-5392-8d21-66c09a798578'; if n <> 1 then raise exception 'stable uuid mapping changed'; end if;
  raise notice 'data checks passed';
end $$;

-- RLS: anonymous visitors see no drafts; a reviewer (admin) sees all seeded drafts.
set role anon;
do $$ declare n int; begin select count(*) into n from public.vocabulary where source_key is not null; if n <> 0 then raise exception 'anon can read % draft entries', n; end if; end $$;
reset role;
set request.jwt.claim.role = 'admin'; set role authenticated;
do $$ declare n int; begin select count(*) into n from public.vocabulary where source_key is not null; if n <> 700 then raise exception 'admin sees % entries, expected 700', n; end if; end $$;
reset role; reset request.jwt.claim.role;

-- Duplicate-lemma rule: 'die Unterkunft' appears twice in 'reisen' (different synonym and word family);
-- both are kept by design because their stable keys and content differ.
do $$ declare n int; begin select count(*) into n from public.vocabulary where topic_id='reisen' and de_word='die Unterkunft'; if n <> 2 then raise exception 'die Unterkunft rows=% expected 2', n; end if; end $$;

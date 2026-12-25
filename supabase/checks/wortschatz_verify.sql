-- READ-ONLY verification for Mein Wortschatz. Safe on any database. Raises an error on the first mismatch.
do $$ declare n int; begin
  select count(*) into n from public.vocabulary_topics; if n <> 20 then raise exception 'topics=% expected 20', n; end if;
  select count(*) into n from public.vocabulary where source_key is not null; if n <> 700 then raise exception 'entries=% expected 700', n; end if;
  select count(distinct source_key) into n from public.vocabulary where source_key is not null; if n <> 700 then raise exception 'distinct keys=% expected 700', n; end if;
  select count(*) into n from public.vocabulary v where v.source_key is not null and v.topic_id is null; if n <> 0 then raise exception '% entries without topic', n; end if;
  select count(*) into n from public.vocabulary_topics t where (select count(*) from public.vocabulary v where v.topic_id=t.id and v.source_key is not null) <> t.target_entries; if n <> 0 then raise exception '% topics without exactly target_entries', n; end if;
  raise notice 'OK: 20 topics, 700 entries, every topic complete';
end $$;
select status, count(*) from public.vocabulary where source_key is not null group by status order by status;
select count(*) as user_vocabulary_rows from public.user_vocabulary;

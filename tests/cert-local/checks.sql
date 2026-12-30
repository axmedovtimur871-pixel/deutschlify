-- LOCAL ONLY. End-to-end checks of the server-authoritative certificate rules.
-- Each step runs as the real API role (authenticated / anon) with the user set the way Supabase sets it.
\set ON_ERROR_STOP 1
create or replace function public.t_ok(p_name text, p_cond boolean) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'CHECK FAILED: %', p_name; end if;
  raise notice 'ok: %', p_name;
end $$;
create or replace function public.t_fails(p_sql text, p_expect text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  if sqlerrm ilike '%' || p_expect || '%' then return true; end if;
  raise exception 'unexpected error (wanted "%"): %', p_expect, sqlerrm;
end $$;
grant execute on function public.t_ok(text, boolean) to public;
grant execute on function public.t_fails(text, text) to public;

-- users and profiles (test accounts only)
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'), ('00000000-0000-0000-0000-0000000000ad');
insert into public.profiles (id, full_name, role) values
  ('00000000-0000-0000-0000-00000000000a', 'Aylin Karimova', 'student'),
  ('00000000-0000-0000-0000-00000000000b', null, 'student'),
  ('00000000-0000-0000-0000-0000000000ad', 'Testadmin', 'admin');

-- answer keys: read as the superuser to build the test; granted read to the test role for the answering step
create temp table keys as select item_key, answer_index from public.level_assessment_items where kind = 'objective';
create temp table keys_ai as select item_key from public.level_assessment_items where kind = 'ai';
grant select on keys, keys_ai to authenticated;
select public.t_ok('seed loaded 35 objective and 10 writing or speaking items', (select count(*) from keys) = 35 and (select count(*) from keys_ai) = 10);

-- ============ student A: full run, all objective answers correct, writing and speaking scored by the AI ============
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select public.level_start_attempt('B1')::text as att \gset
select public.t_ok('start attempt returns an id for the signed-in student', :'att' <> '');
select count(public.level_submit_answer(:'att', k.item_key, k.answer_index)) from keys k \gset
select count(public.level_submit_ai(:'att', k.item_key, 'Ich wohne in Berlin und arbeite als Lehrer. Ich mag meine Arbeit sehr.', '{"task":4,"grammar":4,"vocabulary":4,"structure":4,"coherence":4}'::jsonb)) from keys_ai k \gset
select public.level_finalize_attempt(:'att') ->> 'certifiableLevel' as cert \gset
select public.t_ok('full evidence certifies C1 (server rules)', :'cert' = 'C1');
select public.t_ok('result is marked as computed on the server', (select result->>'source' from public.level_assessment_attempts where id = :'att') = 'server');

-- forgery attempts by the student
select public.t_ok('student cannot insert a finished attempt with a chosen level', public.t_fails($$insert into public.level_assessment_attempts (user_id, declared_level, status, config_version, result, completed_at) values ('00000000-0000-0000-0000-00000000000a','C1','completed','dk-level-v1','{"status":"completed","certifiableLevel":"C1","aiUnverified":false}', now())$$, 'permission denied'));
select public.t_ok('student cannot rewrite a stored result', public.t_fails('update public.level_assessment_attempts set result = ''{"status":"completed","certifiableLevel":"C1"}'' where id = ''' || :'att' || '''', 'permission denied'));
select public.t_ok('student cannot insert a certificate', public.t_fails($$insert into public.certificates (certificate_no, verification_code, user_id, holder_name, kind, level, template_id) values ('DK-FAKE-000001','FAKECODE00000001','00000000-0000-0000-0000-00000000000a','Aylin','level','C1','level_v1')$$, 'permission denied'));
select public.t_ok('student cannot read the answer keys', public.t_fails('select * from public.level_assessment_items', 'permission denied'));
select public.t_ok('student cannot answer in a closed attempt', public.t_fails('select public.level_submit_answer(''' || :'att' || ''', ''A1-g1'', 0)', 'attempt is closed'));
select public.t_ok('student cannot issue a certificate', (public.admin_issue_level_certificate(:'att', 'C1') ->> 'reason') = 'forbidden');
select public.t_ok('student cannot revoke a certificate', public.t_fails('select public.admin_revoke_certificate(gen_random_uuid(), ''x'')', 'forbidden'));
select public.t_ok('student cannot confirm an AI review', public.t_fails('select public.admin_confirm_ai_review(''' || :'att' || ''')', 'forbidden'));
select public.t_ok('student sees only own attempts', (select count(*) from public.level_assessment_attempts where user_id <> auth.uid()) = 0);

-- invalid inputs on a new attempt
select public.level_start_attempt('B1')::text as att4 \gset
select public.t_ok('short writing text refused', public.t_fails('select public.level_submit_ai(''' || :'att4' || ''', ''B1-w1'', ''zu kurz'', ''{"task":4,"grammar":4,"vocabulary":4,"structure":4,"coherence":4}'')', 'text length'));
select public.t_ok('score above 5 refused', public.t_fails('select public.level_submit_ai(''' || :'att4' || ''', ''B1-w1'', ''Ich schreibe ein genug langes Beispiel für den Test.'', ''{"task":6,"grammar":4,"vocabulary":4,"structure":4,"coherence":4}'')', 'between 0 and 5'));
select public.t_ok('choice outside the four options refused', public.t_fails('select public.level_submit_answer(''' || :'att4' || ''', ''A1-g1'', 7)', 'invalid choice'));
select public.t_ok('AI item cannot be answered as objective', public.t_fails('select public.level_submit_answer(''' || :'att4' || ''', ''B1-w1'', 0)', 'not an objective item'));
select public.t_ok('objective item cannot be scored as AI', public.t_fails('select public.level_submit_ai(''' || :'att4' || ''', ''A1-g1'', ''Ich schreibe ein genug langes Beispiel für den Test.'', ''{"task":4,"grammar":4,"vocabulary":4,"structure":4,"coherence":4}'')', 'not an ai item'));
select public.level_submit_answer(:'att4', 'A1-g1', 0) \gset
select public.t_ok('an attempt cannot be answered twice', public.t_fails('select public.level_submit_answer(''' || :'att4' || ''', ''A1-g1'', 0)', 'already answered'));

-- ============ administrator: review, issue, duplicates, revoke, verify ============
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
select public.t_ok('issuance refused while writing and speaking are unreviewed', (public.admin_issue_level_certificate(:'att', 'C1') ->> 'reason') = 'writing or speaking score not yet reviewed by an administrator');
select public.admin_confirm_ai_review(:'att') ->> 'reviewed_items' as rv \gset
select public.t_ok('administrator reviewed all 10 writing and speaking answers', :'rv' = '10');
select public.admin_issue_level_certificate(:'att', 'C1') ->> 'ok' as ok1 \gset
select public.t_ok('C1 issued after review', :'ok1' = 'true');
select public.t_ok('the same level is not issued twice', (public.admin_issue_level_certificate(:'att', 'C1') ->> 'reason') = 'duplicate valid certificate');
select public.t_ok('a lower level can be issued from the same certified attempt', (public.admin_issue_level_certificate(:'att', 'B1') ->> 'ok') = 'true');
select public.t_ok('an unknown level is refused', (public.admin_issue_level_certificate(:'att', 'Z9') ->> 'reason') = 'level not certifiable');
select id::text as cid, verification_code as code from public.certificates where level = 'C1' and status = 'valid' \gset
select public.t_ok('revocation without a reason is refused', public.t_fails('select public.admin_revoke_certificate(''' || :'cid' || '''::uuid, ''  '')', 'reason_required'));
select public.admin_revoke_certificate(:'cid'::uuid, 'Testwiderruf');
select public.t_ok('a revoked certificate cannot be revoked again', public.t_fails('select public.admin_revoke_certificate(''' || :'cid' || '''::uuid, ''nochmal'')', 'already revoked'));
select public.t_ok('a revoked level can be issued again (only one valid certificate per level)', (public.admin_issue_level_certificate(:'att', 'C1') ->> 'ok') = 'true');

-- student B: partial run, then full run without a name
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select public.level_start_attempt('A2')::text as bp \gset
select public.level_submit_answer(:'bp', 'A1-g1', 0) \gset
select public.level_submit_answer(:'bp', 'A1-v1', 0) \gset
select public.level_finalize_attempt(:'bp') ->> 'status' as bst \gset
select public.t_ok('a partial attempt is incomplete', :'bst' = 'incomplete');
select public.t_ok('student B cannot see student A certificates', (select count(*) from public.certificates) = 0);
select public.t_ok('student B cannot read student A attempts', (select count(*) from public.level_assessment_attempts where user_id = '00000000-0000-0000-0000-00000000000a') = 0);
select public.t_ok('student B cannot answer student A attempt', public.t_fails('select public.level_submit_answer(''' || :'att' || ''', ''A1-g1'', 0)', 'attempt not found'));

select public.level_start_attempt('A2')::text as bf \gset
select count(public.level_submit_answer(:'bf', k.item_key, k.answer_index)) from keys k \gset
select count(public.level_submit_ai(:'bf', k.item_key, 'Ich wohne in Hamburg und arbeite viel. Das gefällt mir sehr gut.', '{"task":4,"grammar":4,"vocabulary":4,"structure":4,"coherence":4}'::jsonb)) from keys_ai k \gset
select public.level_finalize_attempt(:'bf') ->> 'certifiableLevel' as bcert \gset
select public.t_ok('student B full run certifies C1 on the server', :'bcert' = 'C1');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
select public.t_ok('incomplete attempt refused for issuance', (public.admin_issue_level_certificate(:'bp', 'A1') ->> 'reason') = 'assessment incomplete');
select public.admin_confirm_ai_review(:'bf') \gset
select public.t_ok('issuance refused when the holder name is missing', (public.admin_issue_level_certificate(:'bf', 'C1') ->> 'reason') = 'holder name missing');

-- ============ public verification (anonymous) ============
reset role;
set role anon;
select public.t_ok('anonymous visitors cannot read the certificate table', public.t_fails('select * from public.certificates', 'permission denied'));
select public.t_ok('anonymous visitors cannot read the answer keys', public.t_fails('select * from public.level_assessment_items', 'permission denied'));
select public.t_ok('verification of a revoked certificate says revoked', (select status from public.verify_certificate(:'code')) = 'revoked');
select public.t_ok('verification returns no holder name or user id', (select to_jsonb(v)::text from public.verify_certificate(:'code') v) not like '%Aylin%' and (select to_jsonb(v)::text from public.verify_certificate(:'code') v) not like '%00000000-0000-0000-0000-00000000000a%');
select public.t_ok('unknown code returns no row', (select count(*) from public.verify_certificate('NOSUCHCODE0000000')) = 0);


-- ============ parity scenario: correct answers, weak AI scores (client and server rules must agree) ============
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select public.level_start_attempt('B1')::text as bq \gset
select count(public.level_submit_answer(:'bq', k.item_key, k.answer_index)) from keys k \gset
select count(public.level_submit_ai(:'bq', k.item_key, 'Ich wohne in Hamburg und arbeite viel. Das gefällt mir sehr gut.', '{"task":2,"grammar":2,"vocabulary":2,"structure":2,"coherence":2}'::jsonb)) from keys_ai k \gset
select coalesce(public.level_finalize_attempt(:'bq') ->> 'certifiableLevel', 'none') as bqc \gset
select public.t_ok('weak AI scores (average 2 of 5) certify no level on the server: ' || :'bqc', :'bqc' = 'none');

-- ============ audit trail ============
reset role;
select public.t_ok('denied attempts are audited (forbidden, unreviewed, duplicate, incomplete, no name)', (select count(*) from public.certificate_audit_logs where action = 'issue_denied') >= 5);
select public.t_ok('issued certificates are audited', (select count(*) from public.certificate_audit_logs where action = 'issued') >= 3);
select public.t_ok('revocation is audited with its reason', (select count(*) from public.certificate_audit_logs where action = 'revoked' and details->>'reason' = 'Testwiderruf') = 1);
select public.t_ok('AI reviews are audited', (select count(*) from public.certificate_audit_logs where action = 'ai_reviewed') = 2);

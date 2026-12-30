-- LOCAL ONLY. End-to-end checks of the server-authoritative assessment and certificate rules (migration 20261231000001).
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
-- Runs an attempt to the end through the SAME functions a client uses (level_next, level_submit_answer,
-- level_skip_item, level_store_ai_scores). mode: strong (correct, AI 4) | weak (correct, AI 2) | skip (correct, AI skipped)
create or replace function public.t_run(p_att uuid, p_mode text) returns int language plpgsql as $$
declare p jsonb; k text; ch int; n int := 0; uid uuid;
  txt text := 'Ich wohne in Berlin und arbeite als Lehrer. Ich mag meine Arbeit sehr.';
  sc jsonb;
begin
  select user_id into uid from public.level_assessment_attempts where id = p_att;
  loop
    p := public.level_next(p_att);
    exit when p is null;
    k := p->>'item_key';
    if p->>'kind' = 'objective' then
      select answer_index into ch from keys where item_key = k;
      perform public.level_submit_answer(p_att, k, ch);
    elsif p_mode = 'skip' then
      perform public.level_skip_item(p_att, k);
    else
      sc := case when p_mode = 'weak' then '{"task":2,"grammar":2,"vocabulary":2,"structure":2,"coherence":2}'::jsonb
                 else '{"task":4,"grammar":4,"vocabulary":4,"structure":4,"coherence":4}'::jsonb end;
      perform public.level_store_ai_scores(uid, p_att, k, txt, sc, 'test-model');
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
grant execute on function public.t_ok(text, boolean) to public;
grant execute on function public.t_fails(text, text) to public;
grant execute on function public.t_run(uuid, text) to public;

-- users (test accounts only)
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'), ('00000000-0000-0000-0000-00000000000c'),
  ('00000000-0000-0000-0000-00000000000d'), ('00000000-0000-0000-0000-0000000000f0'), ('00000000-0000-0000-0000-0000000000f1'),
  ('00000000-0000-0000-0000-0000000000ad');
insert into public.profiles (id, full_name, role) values
  ('00000000-0000-0000-0000-00000000000a', 'Aylin Karimova', 'student'),
  ('00000000-0000-0000-0000-00000000000b', null, 'student'),
  ('00000000-0000-0000-0000-00000000000c', 'Chris Test', 'student'),
  ('00000000-0000-0000-0000-00000000000d', 'Dilnoza Test', 'student'),
  ('00000000-0000-0000-0000-0000000000f0', 'Farid Test', 'student'),
  ('00000000-0000-0000-0000-0000000000f1', 'Gulnora Test', 'student'),
  ('00000000-0000-0000-0000-0000000000ad', 'Testadmin', 'admin');

select public.t_ok('seed: 35 objective and 10 writing or speaking items', (select count(*) from public.level_assessment_items where kind = 'objective') = 35 and (select count(*) from public.level_assessment_items where kind = 'ai') = 10);
create temp table keys as select item_key, answer_index from public.level_assessment_items;
grant select on keys to authenticated, anon, service_role;
-- Answers objective items correctly (through the same functions) until the next served item is an AI task. Returns its key.
create or replace function public.t_to_ai(p_att uuid) returns text language plpgsql as $$
declare p jsonb; ch int;
begin
  loop
    p := public.level_next(p_att);
    exit when p is null or p->>'kind' = 'ai';
    select answer_index into ch from keys where item_key = p->>'item_key';
    perform public.level_submit_answer(p_att, p->>'item_key', ch);
  end loop;
  return p->>'item_key';
end $$;
grant execute on function public.t_to_ai(uuid) to public;


-- ============ student A: full strong run, server certifies C1; cooldown afterwards ============
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select public.level_start_attempt('B1')::text as att \gset
select public.t_ok('start returns the attempt id for the signed-in student', :'att' <> '');
select public.t_ok('start again returns the same open attempt', public.level_start_attempt('B1')::text = :'att');
reset role;
select public.t_run(:'att'::uuid, 'strong') as n \gset
set role authenticated;
select public.t_ok('a full run serves all 45 items', :'n' = '45');
select public.level_finalize_attempt(:'att') ->> 'certifiableLevel' as cert \gset
select public.t_ok('full evidence certifies C1 on the server', :'cert' = 'C1');
select public.t_ok('result is marked as computed on the server', (select result->>'source' from public.level_assessment_attempts where id = :'att') = 'server');
select public.t_ok('a second assessment within 24 hours is refused', public.t_fails('select public.level_start_attempt(''B1'')', 'cooldown'));

-- forgery attempts by the student
select public.t_ok('student cannot insert a finished attempt with a chosen level', public.t_fails($$insert into public.level_assessment_attempts (user_id, declared_level, current_level, status, config_version, result, completed_at) values ('00000000-0000-0000-0000-00000000000a','C1','C1','completed','dk-level-v1','{"status":"completed","certifiableLevel":"C1","aiUnverified":false}', now())$$, 'permission denied'));
select public.t_ok('student cannot rewrite a stored result', public.t_fails('update public.level_assessment_attempts set result = ''{"status":"completed","certifiableLevel":"C1"}'' where id = ''' || :'att' || '''', 'permission denied'));
select public.t_ok('student cannot insert a certificate', public.t_fails($$insert into public.certificates (certificate_no, verification_code, user_id, holder_name, kind, level, template_id) values ('DK-FAKE-000001','FAKECODE00000001','00000000-0000-0000-0000-00000000000a','Aylin','level','C1','level_v1')$$, 'permission denied'));
select public.t_ok('student cannot read the answer keys or the bank', public.t_fails('select * from public.level_assessment_items', 'permission denied'));
select public.t_ok('student cannot write scores directly', public.t_fails('insert into public.level_assessment_answers (attempt_id, item_key, level, skill, kind, ai_scores) values (''' || :'att' || ''', ''A1-w1'', ''A1'', ''writing'', ''ai'', ''{}'')', 'permission denied'));
select public.t_ok('student cannot call the service-only score store', public.t_fails('select public.level_store_ai_scores(''00000000-0000-0000-0000-00000000000a'', ''' || :'att' || ''', ''A1-w1'', ''Ich schreibe einen genug langen Text.'', ''{"task":5,"grammar":5,"vocabulary":5,"structure":5,"coherence":5}'', ''x'')', 'permission denied'));
select public.t_ok('student cannot answer a closed attempt', public.t_fails('select public.level_submit_answer(''' || :'att' || ''', ''A1-g1'', 0)', 'attempt is closed'));
select public.t_ok('student cannot issue a certificate', (public.admin_issue_level_certificate(:'att', 'C1') ->> 'reason') = 'forbidden');
select public.t_ok('student cannot revoke a certificate', public.t_fails('select public.admin_revoke_certificate(gen_random_uuid(), ''x'')', 'forbidden'));
select public.t_ok('student cannot confirm an AI review', public.t_fails('select public.admin_confirm_ai_review(''' || :'att' || ''')', 'forbidden'));
select public.t_ok('student sees only own attempts', (select count(*) from public.level_assessment_attempts where user_id <> auth.uid()) = 0);

-- ============ server-chosen items: no answer, no bank, no correctness flag reaches the client ============
reset role; set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
select public.level_start_attempt('A1')::text as ca \gset
select public.level_next(:'ca'::uuid)::text as p0 \gset
select public.t_ok('the first payload carries an item key, a question and four options', (:'p0'::jsonb ->> 'item_key') is not null and (:'p0'::jsonb -> 'options') is not null and jsonb_array_length(:'p0'::jsonb -> 'options') = 4);
select public.t_ok('the payload never carries an answer key or a correctness flag', (select not (p ? 'answer_index') and not (p ? 'correct') and not (p ? 'answer') from (select :'p0'::jsonb as p) x));
select public.t_ok('a submitted answer returns only {ok}', (select public.level_submit_answer(:'ca'::uuid, :'p0'::jsonb ->> 'item_key', 3)::text) = '{"ok": true}');
select public.t_ok('answering an item that is not the current one is refused', public.t_fails('select public.level_submit_answer(''' || :'ca' || ''', ''C1-h1'', 0)', 'not the current item'));
select public.t_ok('the choice must be one of the four options', public.t_fails('select public.level_submit_answer(''' || :'ca' || ''', (select level_next(''' || :'ca' || '''::uuid)->>''item_key''), 7)', 'invalid choice'));
select public.t_ok('the learner cannot read the answers of other attempts', (select count(*) from public.level_assessment_answers where attempt_id = :'att'::uuid) = 0);
reset role;
select public.t_ok('the staircase moved down after a wrong answer (A1 stays at A1)', (select current_level from public.level_assessment_attempts where id = :'ca'::uuid) = 'A1');

-- skip and quota, through the functions a client uses
select public.t_to_ai(:'ca'::uuid) as ai1 \gset
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
select public.level_skip_item(:'ca'::uuid, :'ai1') as skipres \gset
select public.t_ok('a served writing or speaking item can be skipped', :'skipres' = '{"ok": true}');
select public.t_ok('a skipped item is not served again', (select level_next(:'ca'::uuid)->>'item_key') <> :'ai1');
select public.t_ok('an objective item cannot be skipped', public.t_fails('select public.level_skip_item(''' || :'ca' || ''', ''A1-g1'')', 'not the current item'));
reset role;
select public.t_to_ai(:'ca'::uuid) as ai2 \gset
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
select public.level_describe_ai_task(:'ca'::uuid, :'ai2') ->> 'skill' as sk \gset
select public.t_ok('a served AI item is described for scoring (skill ' || :'sk' || ')', :'sk' in ('writing','speaking'));
reset role;
select public.t_ok('describing spends one unit of quota', (select calls from public.level_ai_calls where user_id = '00000000-0000-0000-0000-00000000000c') = 1);
update public.level_ai_calls set calls = 60 where user_id = '00000000-0000-0000-0000-00000000000c';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
select public.t_ok('at the daily limit the server refuses further scoring', public.t_fails('select public.level_describe_ai_task(''' || :'ca' || ''', ''' || :'ai2' || ''')', 'quota'));
reset role;

-- ============ administrator: review, issue, duplicates, revoke, verify ============
reset role; set role authenticated;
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
select public.t_ok('a revoked level can be issued again (one valid certificate per level)', (public.admin_issue_level_certificate(:'att', 'C1') ->> 'ok') = 'true');

-- ============ student B: no name; full strong run; issuance refused for the missing name ============
reset role; set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select public.level_start_attempt('B2')::text as bf \gset
reset role;
select public.t_run(:'bf'::uuid, 'strong') as nb \gset
set role authenticated;
select public.level_finalize_attempt(:'bf') ->> 'certifiableLevel' as bcert \gset
select public.t_ok('student B full run certifies C1 on the server', :'bcert' = 'C1');
reset role; set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
select public.admin_confirm_ai_review(:'bf') \gset
select public.t_ok('issuance refused when the holder name is missing', (public.admin_issue_level_certificate(:'bf', 'C1') ->> 'reason') = 'holder name missing');

-- ============ student D: skips the AI tasks, incomplete ============
reset role; set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
select public.level_start_attempt('A2')::text as dp \gset
reset role;
select public.t_run(:'dp'::uuid, 'skip') as nd \gset
set role authenticated;
select public.level_finalize_attempt(:'dp') ->> 'status' as dst \gset
select public.t_ok('skipped writing and speaking leave the assessment incomplete', :'dst' = 'incomplete');
reset role; set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
select public.t_ok('incomplete attempt refused for issuance', (public.admin_issue_level_certificate(:'dp', 'A1') ->> 'reason') = 'assessment incomplete');

-- ============ attempt limit: three attempts in 30 days ============
reset role;
insert into public.level_assessment_attempts (user_id, declared_level, current_level, status, config_version, started_at, completed_at, result)
select '00000000-0000-0000-0000-0000000000f1', 'A1', 'A1', 'abandoned', 'dk-level-v1', now() - (i || ' days')::interval, null, null from generate_series(2,4) i;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
select public.t_ok('a fourth assessment within 30 days is refused', public.t_fails('select public.level_start_attempt(''A1'')', 'attempt limit'));

-- ============ parity scenario: correct answers, weak AI scores (client and server rules must agree) ============
reset role; set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f0', false);
select public.level_start_attempt('B1')::text as fa \gset
reset role;
select public.t_run(:'fa'::uuid, 'weak') as nf \gset
set role authenticated;
select coalesce(public.level_finalize_attempt(:'fa') ->> 'certifiableLevel', 'none') as fcert \gset
select public.t_ok('weak AI scores (average 2 of 5) certify no level on the server: ' || :'fcert', :'fcert' = 'none');

-- ============ public verification (anonymous) ============
reset role; set role anon;
select public.t_ok('anonymous visitors cannot read the certificate table', public.t_fails('select * from public.certificates', 'permission denied'));
select public.t_ok('anonymous visitors cannot read the answer keys', public.t_fails('select * from public.level_assessment_items', 'permission denied'));
select public.t_ok('verification of a revoked certificate says revoked', (select status from public.verify_certificate(:'code')) = 'revoked');
select public.t_ok('verification shows initials only, never the name or the user id', (select to_jsonb(v)::text from public.verify_certificate(:'code') v) not like '%Aylin%' and (select to_jsonb(v)::text from public.verify_certificate(:'code') v) not like '%00000000-0000-0000-0000-00000000000a%' and (select holder_initials from public.verify_certificate(:'code')) = 'A. K.');
select public.t_ok('unknown code returns no row', (select count(*) from public.verify_certificate('NOSUCHCODE0000000')) = 0);

-- ============ audit trail ============
reset role;
select public.t_ok('denied attempts are audited', (select count(*) from public.certificate_audit_logs where action = 'issue_denied') >= 5);
select public.t_ok('issued certificates are audited', (select count(*) from public.certificate_audit_logs where action = 'issued') >= 3);
select public.t_ok('revocation is audited with its reason', (select count(*) from public.certificate_audit_logs where action = 'revoked' and details->>'reason' = 'Testwiderruf') = 1);
select public.t_ok('AI reviews are audited', (select count(*) from public.certificate_audit_logs where action = 'ai_reviewed') = 2);

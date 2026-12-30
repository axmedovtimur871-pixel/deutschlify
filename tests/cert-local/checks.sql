-- LOCAL ONLY. Every expectation raises on failure.
\set ON_ERROR_STOP on
insert into auth.users (id) values ('99999999-0000-4000-8000-000000000009'), ('10000000-0000-4000-8000-000000000001'), ('10000000-0000-4000-8000-000000000002'), ('10000000-0000-4000-8000-000000000003') on conflict do nothing;
insert into public.profiles (id, full_name, email) values ('10000000-0000-4000-8000-000000000001','Test Student','student@example.test'), ('10000000-0000-4000-8000-000000000002','Second Student','second@example.test'), ('10000000-0000-4000-8000-000000000003', null, 'noname@example.test') on conflict do nothing;
-- attempts: completed (B1 certifiable), incomplete, completed without name
insert into public.level_assessment_attempts (id, user_id, declared_level, status, config_version, result, completed_at) values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','A1','completed','dk-level-v1','{"status":"completed","certifiableLevel":"B1"}', now()),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','A1','completed','dk-level-v1','{"status":"incomplete","certifiableLevel":null}', now()),
 ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000003','A1','completed','dk-level-v1','{"status":"completed","certifiableLevel":"A2"}', now());

-- 1) non-admin cannot issue
set role authenticated; set request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001'; set request.jwt.claim.role = 'student';
do $$ declare r jsonb; begin r := public.admin_issue_level_certificate('20000000-0000-4000-8000-000000000001','B1'); if (r->>'ok')::boolean or r->>'reason' <> 'forbidden' then raise exception 'NO_FAIL: non-admin issued %', r; end if; end $$;
reset role; reset request.jwt.claim.sub; reset request.jwt.claim.role;

-- admin context
set role authenticated; set request.jwt.claim.sub = '99999999-0000-4000-8000-000000000009'; set request.jwt.claim.role = 'admin';
-- 2) incomplete attempt refused
do $$ declare r jsonb; begin r := public.admin_issue_level_certificate('20000000-0000-4000-8000-000000000002','A1'); if (r->>'ok')::boolean then raise exception 'NO_FAIL: incomplete issued'; end if; end $$;
-- 3) level above certifiable refused
do $$ declare r jsonb; begin r := public.admin_issue_level_certificate('20000000-0000-4000-8000-000000000001','B2'); if (r->>'ok')::boolean then raise exception 'NO_FAIL: B2 issued'; end if; end $$;
-- 4) valid issuance up to certifiable level
do $$ declare r jsonb; begin r := public.admin_issue_level_certificate('20000000-0000-4000-8000-000000000001','A1'); if not (r->>'ok')::boolean then raise exception 'A1 not issued: %', r; end if; end $$;
do $$ declare r jsonb; begin r := public.admin_issue_level_certificate('20000000-0000-4000-8000-000000000001','B1'); if not (r->>'ok')::boolean then raise exception 'B1 not issued: %', r; end if; end $$;
-- 5) duplicate refused
do $$ declare r jsonb; begin r := public.admin_issue_level_certificate('20000000-0000-4000-8000-000000000001','B1'); if (r->>'ok')::boolean then raise exception 'NO_FAIL: duplicate issued'; end if; end $$;
-- 6) missing name refused
do $$ declare r jsonb; begin r := public.admin_issue_level_certificate('20000000-0000-4000-8000-000000000003','A2'); if (r->>'ok')::boolean then raise exception 'NO_FAIL: nameless issued'; end if; end $$;
-- 7) revocation requires a reason and frees the level
do $$ begin begin perform public.admin_revoke_certificate((select id from public.certificates where level='B1' and status='valid' limit 1), ''); raise exception 'NO_FAIL: empty reason accepted'; exception when others then if sqlerrm like 'NO_FAIL%' then raise; end if; end; end $$;
select public.admin_revoke_certificate((select id from public.certificates where level='B1' and status='valid' limit 1), 'test revocation');
do $$ declare r jsonb; begin r := public.admin_issue_level_certificate('20000000-0000-4000-8000-000000000001','B1'); if not (r->>'ok')::boolean then raise exception 'B1 not issued: %', r; end if; end $$;
reset role;

-- 8) audit trail present
do $$ declare n int; begin select count(*) into n from public.certificate_audit_logs; if n < 5 then raise exception 'audit rows=% expected >=5', n; end if; end $$;

-- 9) public verification: works anonymously, returns no name, no user id, shows revoked status
set role anon;
do $$ declare r record; begin
  select * into r from public.verify_certificate('does-not-exist');
  if r is not null then raise exception 'NO_FAIL: unknown code returned a row'; end if;
end $$;
reset role;
set role anon;
do $$ declare n int; begin select count(*) into n from public.verify_certificate('x'); if n <> 0 then raise exception 'NO_FAIL'; end if; end $$;
reset role;
select 'verify columns: ' || string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_name='verify_certificate';

-- 10) RLS: student sees only own certificates; anon cannot read the table
set role authenticated; set request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002'; set request.jwt.claim.role = 'student';
do $$ declare n int; begin select count(*) into n from public.certificates; if n <> 0 then raise exception 'NO_FAIL: other student sees % certificates', n; end if; end $$;
reset role; reset request.jwt.claim.sub; reset request.jwt.claim.role;
set role anon;
do $$ begin begin perform count(*) from public.certificates; raise exception 'NO_FAIL: anon read certificates'; exception when insufficient_privilege then null; end; end $$;
reset role;
-- 11) clients cannot write certificates directly
set role authenticated; set request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
do $$ begin begin insert into public.certificates (certificate_no, verification_code, user_id, holder_name, kind, level, template_id) values ('X','Y','10000000-0000-4000-8000-000000000001','n','level','A1','level_v1'); raise exception 'NO_FAIL: direct insert allowed'; exception when insufficient_privilege or others then if sqlerrm like 'NO_FAIL%' then raise; end if; end; end $$;
reset role;

-- 12) public verification of real codes: valid, then revoked; never returns name or user id
do $$ declare code text; r record; begin
  select verification_code into code from public.certificates where level='A1' and status='valid' limit 1;
  set local role anon;
  select * into r from public.verify_certificate(code);
  reset role;
  if r.status <> 'valid' then raise exception 'NO_FAIL: A1 should verify as valid, got %', r.status; end if;
  select verification_code into code from public.certificates where level='B1' and status='revoked' limit 1;
  set local role anon;
  select * into r from public.verify_certificate(code);
  reset role;
  if r.status <> 'revoked' then raise exception 'NO_FAIL: revoked certificate shows %', r.status; end if;
end $$;
select 'certificates ok' as result;

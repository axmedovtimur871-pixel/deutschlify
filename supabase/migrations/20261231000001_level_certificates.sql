-- DEUTSCH KOMPASS platform certificates and the level assessment record.
-- ADDITIVE ONLY. No existing table, row, policy or progress is changed.
-- Certificates are issued by Deutsch Kompass. They are NOT Goethe-Institut, telc or governmental certificates.
-- Scoring and rules: frontend/build/lvlcert_logic.js (version dk-level-v1). The SAME rules are implemented in
-- level_finalize_attempt() below; tests/cert-local/parity checks that both produce the same result.
-- Clients never write results, grades or certificates. Functions do, on the server.

-- 0) Extensions used by the certificate code (Supabase keeps them in schema "extensions")
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- 1) Item table: the ANSWER KEYS live here. No client role can read it.
create table if not exists public.level_assessment_items (
  item_key text primary key,
  level text not null check (level in ('A1','A2','B1','B2','C1')),
  skill text not null check (skill in ('grammar','vocabulary','reading','listening','writing','speaking')),
  kind text not null check (kind in ('objective','ai','audio')),
  answer_index integer check (answer_index is null or answer_index between 0 and 3),
  constraint objective_has_key check (kind <> 'objective' or answer_index is not null)
);
alter table public.level_assessment_items enable row level security;
revoke all on public.level_assessment_items from anon, authenticated;

-- 2) Attempts (one student, one run)
create table if not exists public.level_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  declared_level text not null check (declared_level in ('A1','A2','B1','B2','C1')),
  status text not null default 'in_progress' check (status in ('in_progress','completed','abandoned')),
  config_version text not null,
  result jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint completed_has_result check (status <> 'completed' or result is not null),
  constraint in_progress_has_no_result check (status <> 'in_progress' or (result is null and completed_at is null))
);
create index if not exists level_attempts_user_idx on public.level_assessment_attempts (user_id, started_at desc);

-- 3) Answers. Written only by the functions; "correct" is computed on the server.
create table if not exists public.level_assessment_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.level_assessment_attempts(id) on delete cascade,
  item_key text not null references public.level_assessment_items(item_key),
  level text not null check (level in ('A1','A2','B1','B2','C1')),
  skill text not null check (skill in ('grammar','vocabulary','reading','listening','writing','speaking')),
  kind text not null check (kind in ('objective','ai')),
  choice integer,
  correct boolean,
  ai_scores jsonb,
  ai_text text check (ai_text is null or char_length(ai_text) <= 4000),
  ai_unverified boolean not null default true,
  answered_at timestamptz not null default now(),
  unique (attempt_id, item_key),
  constraint objective_graded check (kind <> 'objective' or (choice is not null and correct is not null)),
  constraint ai_scored check (kind <> 'ai' or ai_scores is not null)
);

-- 4) Certificate templates (design data, public read of active templates)
create table if not exists public.certificate_templates (
  id text primary key,
  kind text not null check (kind in ('level','course','achievement')),
  title_de text not null,
  title_uz text not null,
  body_de text not null,
  version integer not null default 1,
  active boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 5) Certificates. Only the issuing function writes here.
create sequence if not exists public.certificate_seq;
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_no text not null unique,
  verification_code text not null unique,
  user_id uuid not null references auth.users(id) on delete restrict,
  holder_name text not null,
  kind text not null check (kind in ('level','course','achievement')),
  level text check (level in ('A1','A2','B1','B2','C1')),
  course_key text,
  achievement_key text,
  template_id text not null references public.certificate_templates(id),
  attempt_id uuid references public.level_assessment_attempts(id) on delete set null,
  status text not null default 'valid' check (status in ('valid','revoked')),
  issued_at timestamptz not null default now(),
  issued_by uuid references auth.users(id),
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id),
  revoke_reason text,
  constraint level_certificate_has_level check (kind <> 'level' or level is not null),
  constraint revoked_has_metadata check (status <> 'revoked' or (revoked_at is not null and revoke_reason is not null))
);
create unique index if not exists certificates_one_valid_level on public.certificates (user_id, level) where kind = 'level' and status = 'valid';
create unique index if not exists certificates_one_valid_course on public.certificates (user_id, course_key) where kind = 'course' and status = 'valid';
create unique index if not exists certificates_one_valid_achievement on public.certificates (user_id, achievement_key) where kind = 'achievement' and status = 'valid';
create index if not exists certificates_user_idx on public.certificates (user_id, issued_at desc);

-- 6) Audit log: issuance, refusal and revocation
create table if not exists public.certificate_audit_logs (
  id uuid primary key default gen_random_uuid(),
  certificate_id uuid references public.certificates(id) on delete set null,
  action text not null check (action in ('issued','issue_denied','revoked','ai_reviewed')),
  actor_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- RLS. Clients may only read their own rows. No client writes to any of these tables.
alter table public.level_assessment_attempts enable row level security;
alter table public.level_assessment_answers enable row level security;
alter table public.certificate_templates enable row level security;
alter table public.certificates enable row level security;
alter table public.certificate_audit_logs enable row level security;

drop policy if exists attempts_own_select on public.level_assessment_attempts;
create policy attempts_own_select on public.level_assessment_attempts for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists attempts_own_insert on public.level_assessment_attempts;
drop policy if exists attempts_own_update on public.level_assessment_attempts;

drop policy if exists answers_own_select on public.level_assessment_answers;
create policy answers_own_select on public.level_assessment_answers for select using (
  exists (select 1 from public.level_assessment_attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.is_admin())));
drop policy if exists answers_own_insert on public.level_assessment_answers;

drop policy if exists templates_public_read on public.certificate_templates;
create policy templates_public_read on public.certificate_templates for select using (active or public.is_admin());
drop policy if exists templates_admin_write on public.certificate_templates;
create policy templates_admin_write on public.certificate_templates for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists certificates_own_select on public.certificates;
create policy certificates_own_select on public.certificates for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists audit_admin_select on public.certificate_audit_logs;
create policy audit_admin_select on public.certificate_audit_logs for select using (public.is_admin());

-- Defence in depth: anonymous visitors cannot read these tables at all (public verification uses a function)
revoke all on public.certificates, public.certificate_audit_logs, public.level_assessment_attempts, public.level_assessment_answers from anon;
-- Clients cannot change these tables directly, whatever the policies say
revoke insert, update, delete on public.level_assessment_attempts, public.level_assessment_answers, public.certificates, public.certificate_audit_logs from authenticated;

-- Templates (Deutsch Kompass design data; no official-status claims)
insert into public.certificate_templates (id, kind, title_de, title_uz, body_de, config) values
  ('level_v1', 'level', 'Deutsch Kompass Stufenzertifikat', 'Deutsch Kompass daraja sertifikati',
   'Dieses Zertifikat bestätigt das Niveau {level} nach dem Deutsch-Kompass-Bewertungsverfahren (Version {config_version}). Es ist ein Plattform-Zertifikat von Deutsch Kompass und keine offizielle Prüfung des Goethe-Instituts, telc oder einer staatlichen Stelle.',
   '{"accent":"#D4AF37","ground":"#0B1E3D"}'::jsonb),
  ('course_v1', 'course', 'Deutsch Kompass Kursabschluss', 'Deutsch Kompass kurs yakunlash sertifikati',
   'Dieses Zertifikat bestätigt den erfolgreichen Abschluss des Kurses {course} einschließlich der Abschlussbewertung. Es ist ein Plattform-Zertifikat von Deutsch Kompass.',
   '{"accent":"#D4AF37","ground":"#0B1E3D"}'::jsonb),
  ('achievement_v1', 'achievement', 'Deutsch Kompass Leistungsnachweis', 'Deutsch Kompass yutuq sertifikati',
   'Dieses Zertifikat würdigt den Meilenstein {achievement}. Es ist ein Plattform-Zertifikat von Deutsch Kompass.',
   '{"accent":"#D4AF37","ground":"#0B1E3D"}'::jsonb)
on conflict (id) do nothing;

-- Helper: unguessable verification code (16 characters, no ambiguous ones)
create or replace function public.certificate_new_code() returns text
language sql volatile set search_path = public, extensions as $$
  select upper(substr(translate(encode(extensions.gen_random_bytes(16), 'hex'), '0123456789abcdef', 'ABCDEFGHJKMNPQRS'), 1, 16))
$$;

-- ============ ASSESSMENT: server side ============
-- Start (signed-in only). Reuses an open attempt from the last 24 hours instead of creating a new one.
create or replace function public.level_start_attempt(p_declared text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid(); aid uuid;
begin
  if uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  if p_declared is null or p_declared not in ('A1','A2','B1','B2','C1') then raise exception 'invalid level'; end if;
  select a.id into aid from public.level_assessment_attempts a
    where a.user_id = uid and a.status = 'in_progress' and a.started_at > now() - interval '24 hours'
    order by a.started_at desc limit 1;
  if aid is not null then return aid; end if;
  insert into public.level_assessment_attempts (user_id, declared_level, status, config_version)
    values (uid, p_declared, 'in_progress', 'dk-level-v1') returning id into aid;
  return aid;
end $$;

-- Answer one objective item. The correct answer is compared on the server; the answer key never leaves it.
create or replace function public.level_submit_answer(p_attempt uuid, p_item text, p_choice integer) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid(); att public.level_assessment_attempts; it public.level_assessment_items; ok boolean;
begin
  if uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  select * into att from public.level_assessment_attempts where id = p_attempt and user_id = uid;
  if not found then raise exception 'attempt not found'; end if;
  if att.status <> 'in_progress' then raise exception 'attempt is closed'; end if;
  select * into it from public.level_assessment_items where item_key = p_item;
  if not found or it.kind <> 'objective' then raise exception 'not an objective item'; end if;
  if p_choice is null or p_choice < 0 or p_choice > 3 then raise exception 'invalid choice'; end if;
  ok := (p_choice = it.answer_index);
  insert into public.level_assessment_answers (attempt_id, item_key, level, skill, kind, choice, correct, ai_unverified)
    values (p_attempt, p_item, it.level, it.skill, 'objective', p_choice, ok, false);
  return jsonb_build_object('correct', ok, 'level', it.level);
exception when unique_violation then raise exception 'item already answered';
end $$;

-- Store a writing score. The score comes from the AI endpoint in the browser, so it is flagged as unverified
-- and certificates need an administrator to review it (see admin_issue_level_certificate).
create or replace function public.level_submit_ai(p_attempt uuid, p_item text, p_text text, p_scores jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid(); att public.level_assessment_attempts; it public.level_assessment_items; k text;
begin
  if uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  select * into att from public.level_assessment_attempts where id = p_attempt and user_id = uid;
  if not found then raise exception 'attempt not found'; end if;
  if att.status <> 'in_progress' then raise exception 'attempt is closed'; end if;
  select * into it from public.level_assessment_items where item_key = p_item;
  if not found or it.kind <> 'ai' then raise exception 'not an ai item'; end if;
  if jsonb_typeof(p_scores) <> 'object' then raise exception 'scores must be an object'; end if;
  if p_text is null or char_length(btrim(p_text)) < 20 or char_length(p_text) > 4000 then raise exception 'text length'; end if;
  foreach k in array array['task','grammar','vocabulary','structure','coherence'] loop
    if jsonb_typeof(p_scores->k) <> 'number' or (p_scores->>k)::numeric not between 0 and 5 then
      raise exception 'score % must be a number between 0 and 5', k;
    end if;
  end loop;
  insert into public.level_assessment_answers (attempt_id, item_key, level, skill, kind, ai_scores, ai_text, ai_unverified)
    values (p_attempt, p_item, it.level, it.skill, 'ai', 
            jsonb_build_object('task', p_scores->'task', 'grammar', p_scores->'grammar', 'vocabulary', p_scores->'vocabulary',
                               'structure', p_scores->'structure', 'coherence', p_scores->'coherence'), p_text, true);
  return jsonb_build_object('ok', true);
exception when unique_violation then raise exception 'item already answered';
end $$;

-- Finalise: computes the result from the stored answers and the answer-key items. Mirrors lvlScore() in
-- lvlcert_logic.js (same constants, same rules). Returns the result and closes the attempt.
create or replace function public.level_finalize_attempt(p_attempt uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  att public.level_assessment_attempts;
  lv text[] := array['A1','A2','B1','B2','C1'];
  req text[] := array['grammar','vocabulary','reading','listening','writing','speaking'];
  min_items_at_level constant int := 6;
  min_acc_at_level constant numeric := 0.70;
  min_acc_skill constant numeric := 0.60;
  min_items_skill constant int := 2;
  min_ai_avg constant numeric := 3.0;
  cells jsonb; levels jsonb; skills jsonb;
  missing text[] := '{}'; reasons text[] := '{}';
  st text; certifiable text := null; estimated text := null; ai_used boolean := false;
  L text; s text; cell jsonb; lvc jsonb; fails text[]; ok_level boolean;
  lv_items int; lv_correct int; lv_acc numeric; sk jsonb; sk_items int; sk_pend int; sk_obj int; sk_corr int; sk_acc numeric; cell_items int; cell_obj int; cell_corr int; cell_ai numeric;
begin
  if uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  select * into att from public.level_assessment_attempts where id = p_attempt and user_id = uid;
  if not found then raise exception 'attempt not found'; end if;
  if att.status <> 'in_progress' then return att.result; end if;

  -- per item: answered?, scored value
  drop table if exists pg_temp._u;
  create temporary table _u on commit drop as
  select i.item_key, i.level, i.skill, i.kind,
         (a.id is not null and (i.kind = 'objective' or a.ai_scores is not null)) as answered,
         a.correct,
         case when a.ai_scores is not null then
           ((a.ai_scores->>'task')::numeric + (a.ai_scores->>'grammar')::numeric + (a.ai_scores->>'vocabulary')::numeric
            + (a.ai_scores->>'structure')::numeric + (a.ai_scores->>'coherence')::numeric) / 5 end as ai_avg
  from public.level_assessment_items i
  left join public.level_assessment_answers a on a.item_key = i.item_key and a.attempt_id = p_attempt;

  select exists (select 1 from _u where ai_avg is not null) into ai_used;

  -- skills (global counts, as in lvlScore)
  skills := '{}'::jsonb;
  foreach s in array req loop
    select count(*) filter (where answered),
           count(*) filter (where not answered),
           count(*) filter (where answered and kind = 'objective'),
           count(*) filter (where answered and kind = 'objective' and correct)
      into sk_items, sk_pend, sk_obj, sk_corr from _u where skill = s;
    sk_acc := case when sk_obj > 0 then sk_corr::numeric / sk_obj end;
    if sk_items < min_items_skill or sk_pend > 0 then missing := missing || s; end if;
    skills := skills || jsonb_build_object(s, jsonb_build_object('items', sk_items, 'pending', sk_pend, 'correct', sk_corr, 'accuracy', sk_acc));
  end loop;
  st := case when cardinality(missing) = 0 then 'completed' else 'incomplete' end;
  if cardinality(missing) > 0 then reasons := reasons || ('missing or pending evidence: ' || array_to_string(missing, ', ')); end if;

  -- levels
  levels := '{}'::jsonb;
  foreach L in array lv loop
    select count(*) filter (where answered), count(*) filter (where answered and kind = 'objective' and correct)
      into lv_items, lv_correct from _u where level = L;
    lv_acc := case when lv_items > 0 then lv_correct::numeric / lv_items end;
    levels := levels || jsonb_build_object(L, jsonb_build_object('items', lv_items, 'correct', lv_correct, 'accuracy', lv_acc));
    if lv_items > 0 and lv_acc >= 0.5 then estimated := L; end if;
  end loop;

  -- certifiable level: climb; stop at the first failing level (same rules as lvlScore)
  if st = 'completed' then
    foreach L in array lv loop
      fails := '{}';
      lvc := levels->L;
      lv_items := (lvc->>'items')::int;
      lv_acc := (lvc->>'accuracy')::numeric;
      if lv_items < min_items_at_level then fails := fails || (L || ': too few items'); end if;
      if lv_acc is null or lv_acc < min_acc_at_level then fails := fails || (L || ': accuracy below threshold'); end if;
      foreach s in array req loop
        select count(*) filter (where answered), count(*) filter (where answered and kind = 'objective' and correct),
               count(*) filter (where answered and kind = 'objective'), avg(ai_avg) filter (where answered and kind = 'ai')
          into cell_items, cell_corr, cell_obj, cell_ai from _u where level = L and skill = s;
        if cell_items < 1 then fails := fails || (L || ': no ' || s || ' evidence'); continue; end if;
        if cell_ai is not null and cell_ai < min_ai_avg then fails := fails || (L || ': ' || s || ' below AI threshold'); end if;
        if cell_obj > 0 and cell_corr::numeric / cell_obj < min_acc_skill then fails := fails || (L || ': ' || s || ' accuracy below threshold'); end if;
      end loop;
      if cardinality(fails) > 0 then reasons := reasons || ('stopped at ' || L); exit; end if;
      certifiable := L;
    end loop;
    if certifiable is null then reasons := array_append(reasons, 'no level meets every certification rule'); end if;
  end if;

  update public.level_assessment_attempts
     set status = 'completed', completed_at = now(), updated_at = now(),
         result = jsonb_build_object(
           'version', 'dk-level-v1', 'status', st, 'reasons', to_jsonb(reasons), 'missingSkills', to_jsonb(missing),
           'skills', skills, 'levels', levels, 'estimatedLevel', estimated, 'certifiableLevel', certifiable,
           'aiUnverified', ai_used, 'source', 'server')
   where id = p_attempt;
  return (select result from public.level_assessment_attempts where id = p_attempt);
end $$;

-- ============ ISSUANCE: administrators only ============
-- Returns jsonb and never raises for a refusal, so every refused attempt is written to the audit log.
create or replace function public.admin_issue_level_certificate(p_attempt uuid, p_level text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  a public.level_assessment_attempts;
  cert_id uuid; holder text; seq bigint; why text;
  order_levels text[] := array['A1','A2','B1','B2','C1'];
  certifiable text;
begin
  if not public.is_admin() then
    insert into public.certificate_audit_logs (action, actor_id, details) values ('issue_denied', auth.uid(),
      jsonb_build_object('attempt', p_attempt, 'level', p_level, 'reason', 'forbidden'));
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select * into a from public.level_assessment_attempts where id = p_attempt;
  if not found then return jsonb_build_object('ok', false, 'reason', 'attempt not found'); end if;
  if a.status <> 'completed' or a.result is null or (a.result->>'status') <> 'completed' then
    why := 'assessment incomplete';
  elsif (a.result->>'certifiableLevel') is null or p_level is null or not (p_level = any(order_levels)) then
    why := 'level not certifiable';
  elsif array_position(order_levels, p_level) > array_position(order_levels, a.result->>'certifiableLevel') then
    why := 'level above certifiable level';
  elsif exists (select 1 from public.level_assessment_answers x where x.attempt_id = a.id and x.ai_unverified) then
    why := 'writing or speaking score not yet reviewed by an administrator';
  end if;
  if why is null then
    select full_name into holder from public.profiles where id = a.user_id;
    if holder is null or btrim(holder) = '' then why := 'holder name missing'; end if;
  end if;
  if why is not null then
    insert into public.certificate_audit_logs (action, actor_id, details) values ('issue_denied', auth.uid(),
      jsonb_build_object('attempt', p_attempt, 'level', p_level, 'reason', why));
    return jsonb_build_object('ok', false, 'reason', why);
  end if;
  seq := nextval('public.certificate_seq');
  begin
    insert into public.certificates (certificate_no, verification_code, user_id, holder_name, kind, level,
      template_id, attempt_id, issued_by)
    values ('DK-' || to_char(now(), 'YYYY') || '-' || p_level || '-' || lpad(seq::text, 6, '0'),
      public.certificate_new_code(), a.user_id, holder, 'level', p_level, 'level_v1', a.id, auth.uid())
    returning id into cert_id;
  exception when unique_violation then
    insert into public.certificate_audit_logs (action, actor_id, details) values ('issue_denied', auth.uid(),
      jsonb_build_object('attempt', p_attempt, 'level', p_level, 'reason', 'duplicate valid certificate'));
    return jsonb_build_object('ok', false, 'reason', 'duplicate valid certificate');
  end;
  insert into public.certificate_audit_logs (certificate_id, action, actor_id, details)
    values (cert_id, 'issued', auth.uid(), jsonb_build_object('level', p_level, 'attempt', p_attempt, 'config', a.config_version));
  return jsonb_build_object('ok', true, 'certificate_id', cert_id);
end $$;

-- Revocation: administrators only, reason required, audited.
create or replace function public.admin_revoke_certificate(p_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_reason is null or btrim(p_reason) = '' then raise exception 'reason_required'; end if;
  update public.certificates set status = 'revoked', revoked_at = now(), revoked_by = auth.uid(), revoke_reason = p_reason
    where id = p_id and status = 'valid';
  if not found then raise exception 'certificate not found or already revoked'; end if;
  insert into public.certificate_audit_logs (certificate_id, action, actor_id, details)
    values (p_id, 'revoked', auth.uid(), jsonb_build_object('reason', p_reason));
end $$;

-- Administrator confirms that the stored writing and speaking texts were reviewed and the scores are acceptable.
create or replace function public.admin_confirm_ai_review(p_attempt uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.level_assessment_answers set ai_unverified = false where attempt_id = p_attempt and ai_unverified;
  get diagnostics n = row_count;
  insert into public.certificate_audit_logs (action, actor_id, details)
    values ('ai_reviewed', auth.uid(), jsonb_build_object('attempt', p_attempt, 'items', n));
  return jsonb_build_object('ok', true, 'reviewed_items', n);
end $$;

-- PUBLIC VERIFICATION: callable without sign-in. Returns only what a third party needs. No name, no user id.
create or replace function public.verify_certificate(p_code text)
returns table (certificate_no text, kind text, level text, title_de text, status text, issued_at timestamptz, issuer text)
language sql stable security definer set search_path = public as $$
  select c.certificate_no, c.kind, c.level, t.title_de, c.status, c.issued_at, 'Deutsch Kompass (Plattform-Zertifikat)'::text
  from public.certificates c join public.certificate_templates t on t.id = c.template_id
  where c.verification_code = upper(btrim(p_code))
$$;

-- Privileges: only the functions are callable by clients. The answer-key table stays closed.
revoke all on function public.level_start_attempt(text) from public;
revoke all on function public.level_submit_answer(uuid, text, integer) from public;
revoke all on function public.level_submit_ai(uuid, text, text, jsonb) from public;
revoke all on function public.level_finalize_attempt(uuid) from public;
revoke all on function public.admin_issue_level_certificate(uuid, text) from public;
revoke all on function public.admin_revoke_certificate(uuid, text) from public;
revoke all on function public.admin_confirm_ai_review(uuid) from public;
grant execute on function public.level_start_attempt(text) to authenticated;
grant execute on function public.level_submit_answer(uuid, text, integer) to authenticated;
grant execute on function public.level_submit_ai(uuid, text, text, jsonb) to authenticated;
grant execute on function public.admin_confirm_ai_review(uuid) to authenticated;
grant execute on function public.level_finalize_attempt(uuid) to authenticated;
grant execute on function public.admin_issue_level_certificate(uuid, text) to authenticated;
grant execute on function public.admin_revoke_certificate(uuid, text) to authenticated;
grant execute on function public.verify_certificate(text) to anon, authenticated;

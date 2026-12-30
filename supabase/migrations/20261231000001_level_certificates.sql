-- DEUTSCH KOMPASS platform certificates and the level assessment record.
-- ADDITIVE ONLY (new tables and functions). No existing table, row, policy or progress is changed.
-- NOT APPLIED TO PRODUCTION. Application needs explicit approval (see docs/certificates/RUNBOOK.md).
--
-- Trust model
-- - Clients cannot write attempts, answers, scores, results, certificates or the audit log.
-- - The server decides the order of items. A client receives only the item it is currently on,
--   never the answer, never the whole bank.
-- - Writing and speaking are scored by the Edge Function level-score, which stores through
--   level_store_ai_scores (service role only). Stored texts need an administrator review before issuance.
-- - Result and issuance rules mirror frontend/build/lvlcert_logic.js (dk-level-v1); tests check both.
-- - public.is_admin() is the production definition (read-only review: docs/certificates/IS_ADMIN_REVIEW.md).

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- 1) Item bank. Answer keys and listening texts are server-only.
create table if not exists public.level_assessment_items (
  item_key text primary key,
  level text not null check (level in ('A1','A2','B1','B2','C1')),
  skill text not null check (skill in ('grammar','vocabulary','reading','listening','writing','speaking')),
  kind text not null check (kind in ('objective','ai')),
  sort_order integer not null,
  question text,
  options jsonb,
  prompt text,
  listening_text text,
  answer_index integer check (answer_index is null or answer_index between 0 and 3),
  constraint objective_has_key check (kind <> 'objective' or answer_index is not null),
  constraint objective_has_options check (kind <> 'objective' or (question is not null and jsonb_array_length(options) = 4)),
  constraint ai_has_prompt check (kind <> 'ai' or prompt is not null)
);
alter table public.level_assessment_items enable row level security;
revoke all on public.level_assessment_items from anon, authenticated;

-- 2) Attempts. current_level is the server's staircase state.
create table if not exists public.level_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  declared_level text not null check (declared_level in ('A1','A2','B1','B2','C1')),
  current_level text not null check (current_level in ('A1','A2','B1','B2','C1')),
  status text not null default 'in_progress' check (status in ('in_progress','completed','abandoned')),
  config_version text not null,
  result jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint completed_has_result check (status <> 'completed' or result is not null),
  constraint in_progress_has_no_result check (status <> 'in_progress' or (result is null and completed_at is null))
);
create index if not exists level_attempts_user_idx on public.level_assessment_attempts (user_id, started_at desc);

-- 3) Answers. Written only by the functions below.
create table if not exists public.level_assessment_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.level_assessment_attempts(id) on delete cascade,
  item_key text not null references public.level_assessment_items(item_key),
  level text not null check (level in ('A1','A2','B1','B2','C1')),
  skill text not null check (skill in ('grammar','vocabulary','reading','listening','writing','speaking')),
  kind text not null check (kind in ('objective','ai')),
  choice integer,
  correct boolean,
  skipped boolean not null default false,
  ai_scores jsonb,
  ai_text text check (ai_text is null or char_length(ai_text) <= 4000),
  ai_model text,
  ai_unverified boolean not null default false, -- set to true only by level_store_ai_scores
  answered_at timestamptz not null default now(),
  unique (attempt_id, item_key),
  constraint objective_graded check (kind <> 'objective' or skipped or (choice is not null and correct is not null)),
  constraint ai_scored check (kind <> 'ai' or skipped or ai_scores is not null),
  constraint skip_only_ai check (not skipped or kind = 'ai')
);

-- 4) Quota for AI scoring (per user and day)
create table if not exists public.level_ai_calls (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  calls integer not null default 0,
  primary key (user_id, day)
);
alter table public.level_ai_calls enable row level security;
revoke all on public.level_ai_calls from anon, authenticated;

-- 5) Certificate templates (design data, public read of active rows)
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

-- 6) Certificates. Only the issuing function writes here.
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

-- 7) Audit log
create table if not exists public.certificate_audit_logs (
  id uuid primary key default gen_random_uuid(),
  certificate_id uuid references public.certificates(id) on delete set null,
  action text not null check (action in ('issued','issue_denied','revoked','ai_reviewed')),
  actor_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- RLS: owners read their own rows; no client writes anywhere.
alter table public.level_assessment_attempts enable row level security;
alter table public.level_assessment_answers enable row level security;
alter table public.certificate_templates enable row level security;
alter table public.certificates enable row level security;
alter table public.certificate_audit_logs enable row level security;

drop policy if exists attempts_own_select on public.level_assessment_attempts;
create policy attempts_own_select on public.level_assessment_attempts for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists answers_own_select on public.level_assessment_answers;
create policy answers_own_select on public.level_assessment_answers for select using (
  exists (select 1 from public.level_assessment_attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.is_admin())));
drop policy if exists templates_public_read on public.certificate_templates;
create policy templates_public_read on public.certificate_templates for select using (active or public.is_admin());
drop policy if exists templates_admin_write on public.certificate_templates;
create policy templates_admin_write on public.certificate_templates for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists certificates_own_select on public.certificates;
create policy certificates_own_select on public.certificates for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists audit_admin_select on public.certificate_audit_logs;
create policy audit_admin_select on public.certificate_audit_logs for select using (public.is_admin());

revoke all on public.certificates, public.certificate_audit_logs, public.level_assessment_attempts, public.level_assessment_answers from anon;
revoke insert, update, delete on public.level_assessment_attempts, public.level_assessment_answers, public.certificates, public.certificate_audit_logs from authenticated;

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

create or replace function public.certificate_new_code() returns text
language sql volatile set search_path = public, extensions as $$
  select upper(substr(translate(encode(extensions.gen_random_bytes(16), 'hex'), '0123456789abcdef', 'ABCDEFGHJKMNPQRS'), 1, 16))
$$;

-- Privacy helper: "Aylin Karimova" -> "A. K."
create or replace function public.certificate_initials(p_name text) returns text
language sql immutable set search_path = public as $$
  select coalesce(string_agg(upper(left(w, 1)) || '.', ' ' order by ord), '')
  from regexp_split_to_table(btrim(coalesce(p_name, '')), '\s+') with ordinality as t(w, ord)
  where w <> ''
$$;

-- ============ ASSESSMENT: server-authoritative ============
-- Staircase (same rule as lvlNextLevel in lvlcert_logic.js): correct moves up one level, wrong moves down one,
-- bounded A1..C1.
create or replace function public.level_staircase(p_current text, p_correct boolean) returns text
language sql immutable as $$
  select (array['A1','A2','B1','B2','C1'])[
    case when p_correct then least(array_position(array['A1','A2','B1','B2','C1'], p_current) + 1, 5)
         else greatest(array_position(array['A1','A2','B1','B2','C1'], p_current) - 1, 1) end]
$$;

-- The item the learner is on now. Order: items at the current level first (objective before writing/speaking),
-- then the rest of the bank in the same order. Skipped and answered items are never returned again.
create or replace function public.level_current_item_key(p_attempt uuid) returns text
language sql stable security definer set search_path = public as $$
  select i.item_key
  from public.level_assessment_items i
  join public.level_assessment_attempts a on a.id = p_attempt
  where not exists (select 1 from public.level_assessment_answers x where x.attempt_id = p_attempt and x.item_key = i.item_key)
  order by (i.level = a.current_level) desc, (i.kind = 'objective') desc, i.sort_order
  limit 1
$$;

create or replace function public.level_owned_open_attempt(p_attempt uuid) returns public.level_assessment_attempts
language plpgsql security definer set search_path = public as $$
declare a public.level_assessment_attempts;
begin
  if auth.uid() is null then raise exception 'sign in required' using errcode = '42501'; end if;
  select * into a from public.level_assessment_attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'attempt not found'; end if;
  if a.status <> 'in_progress' then raise exception 'attempt is closed'; end if;
  return a;
end $$;

-- Start: reuses an open attempt; otherwise enforces a 24-hour gap after a finished attempt and at most three attempts in 30 days.
create or replace function public.level_start_attempt(p_declared text) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); aid uuid; recent int;
begin
  if uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  if p_declared is null or p_declared not in ('A1','A2','B1','B2','C1') then raise exception 'invalid level'; end if;
  select a.id into aid from public.level_assessment_attempts a
    where a.user_id = uid and a.status = 'in_progress' and a.started_at > now() - interval '24 hours'
    order by a.started_at desc limit 1;
  if aid is not null then return aid; end if;
  if exists (select 1 from public.level_assessment_attempts a where a.user_id = uid and a.status = 'completed' and a.completed_at > now() - interval '24 hours') then
    raise exception 'cooldown: wait 24 hours after a finished assessment';
  end if;
  select count(*) into recent from public.level_assessment_attempts a where a.user_id = uid and a.started_at > now() - interval '30 days';
  if recent >= 3 then raise exception 'attempt limit: at most 3 assessments in 30 days'; end if;
  insert into public.level_assessment_attempts (user_id, declared_level, current_level, status, config_version)
    values (uid, p_declared, p_declared, 'in_progress', 'dk-level-v1') returning id into aid;
  return aid;
end $$;

-- The next item for the learner, or null when none is left. Carries the question and options, never an answer.
-- A listening text is included only for the listening item that is served now.
create or replace function public.level_next(p_attempt uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.level_assessment_attempts; k text; it public.level_assessment_items; done int; total int;
begin
  a := public.level_owned_open_attempt(p_attempt);
  k := public.level_current_item_key(p_attempt);
  if k is null then return null; end if;
  select * into it from public.level_assessment_items where item_key = k;
  select count(*) into done from public.level_assessment_answers where attempt_id = p_attempt;
  select count(*) into total from public.level_assessment_items;
  return jsonb_build_object(
    'item_key', it.item_key, 'level', it.level, 'skill', it.skill, 'kind', it.kind,
    'question', it.question, 'options', it.options, 'task', it.prompt,
    'listening_text', case when it.skill = 'listening' then it.listening_text end,
    'progress', jsonb_build_object('done', done, 'total', total, 'level', a.current_level));
end $$;

-- Objective answer. The server checks that this is the served item, records the result and moves the staircase.
-- Returns only {ok}: no "correct" flag reaches the client.
create or replace function public.level_submit_answer(p_attempt uuid, p_item text, p_choice integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.level_assessment_attempts; it public.level_assessment_items; ok boolean;
begin
  a := public.level_owned_open_attempt(p_attempt);
  if p_item is distinct from public.level_current_item_key(p_attempt) then raise exception 'not the current item'; end if;
  select * into it from public.level_assessment_items where item_key = p_item;
  if it.kind <> 'objective' then raise exception 'not an objective item'; end if;
  if p_choice is null or p_choice < 0 or p_choice > 3 then raise exception 'invalid choice'; end if;
  ok := (p_choice = it.answer_index);
  insert into public.level_assessment_answers (attempt_id, item_key, level, skill, kind, choice, correct)
    values (p_attempt, p_item, it.level, it.skill, 'objective', p_choice, ok);
  update public.level_assessment_attempts set current_level = public.level_staircase(a.current_level, ok) where id = p_attempt;
  return jsonb_build_object('ok', true);
end $$;

-- Skip a writing or speaking task (for example, speech recognition is not available on the device).
-- A skipped task is never scored and leaves the assessment incomplete.
create or replace function public.level_skip_item(p_attempt uuid, p_item text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare it public.level_assessment_items;
begin
  perform public.level_owned_open_attempt(p_attempt);
  if p_item is distinct from public.level_current_item_key(p_attempt) then raise exception 'not the current item'; end if;
  select * into it from public.level_assessment_items where item_key = p_item;
  if it.kind <> 'ai' then raise exception 'only writing or speaking can be skipped'; end if;
  insert into public.level_assessment_answers (attempt_id, item_key, level, skill, kind, skipped)
    values (p_attempt, p_item, it.level, it.skill, 'ai', true);
  return jsonb_build_object('ok', true);
end $$;

-- Called by the Edge Function with the learner's own token. Confirms the served AI item and spends one unit of quota.
create or replace function public.level_describe_ai_task(p_attempt uuid, p_item text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.level_assessment_attempts; it public.level_assessment_items; n_calls int;
begin
  a := public.level_owned_open_attempt(p_attempt);
  if p_item is distinct from public.level_current_item_key(p_attempt) then raise exception 'not the current item'; end if;
  select * into it from public.level_assessment_items where item_key = p_item;
  if it.kind <> 'ai' then raise exception 'not an ai item'; end if;
  insert into public.level_ai_calls (user_id, day, calls) values (a.user_id, current_date, 1)
    on conflict (user_id, day) do update set calls = public.level_ai_calls.calls + 1
    where public.level_ai_calls.calls < 60
    returning calls into n_calls;
  if n_calls is null then raise exception 'quota: daily scoring limit reached'; end if;
  return jsonb_build_object('task', it.prompt, 'level', it.level, 'skill', it.skill);
end $$;

-- Stored by the Edge Function with the service role only. The owner and the served item are checked again here.
create or replace function public.level_store_ai_scores(p_user uuid, p_attempt uuid, p_item text, p_text text, p_scores jsonb, p_model text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.level_assessment_attempts; it public.level_assessment_items; k text;
begin
  select * into a from public.level_assessment_attempts where id = p_attempt and user_id = p_user;
  if not found then raise exception 'attempt not found'; end if;
  if a.status <> 'in_progress' then raise exception 'attempt is closed'; end if;
  if p_item is distinct from public.level_current_item_key(p_attempt) then raise exception 'not the current item'; end if;
  select * into it from public.level_assessment_items where item_key = p_item;
  if it.kind <> 'ai' then raise exception 'not an ai item'; end if;
  if p_text is null or char_length(btrim(p_text)) < 20 or char_length(p_text) > 4000 then raise exception 'text length'; end if;
  if jsonb_typeof(p_scores) <> 'object' then raise exception 'scores must be an object'; end if;
  foreach k in array array['task','grammar','vocabulary','structure','coherence'] loop
    if jsonb_typeof(p_scores->k) <> 'number' or (p_scores->>k)::numeric not between 0 and 5 then
      raise exception 'score % must be a number between 0 and 5', k;
    end if;
  end loop;
  insert into public.level_assessment_answers (attempt_id, item_key, level, skill, kind, ai_scores, ai_text, ai_model, ai_unverified)
    values (p_attempt, p_item, it.level, it.skill, 'ai',
            jsonb_build_object('task', p_scores->'task', 'grammar', p_scores->'grammar', 'vocabulary', p_scores->'vocabulary',
                               'structure', p_scores->'structure', 'coherence', p_scores->'coherence'),
            p_text, p_model, true);
  return jsonb_build_object('ok', true);
end $$;

-- Finalise (server computes; mirrors lvlScore in lvlcert_logic.js).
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
  skills jsonb; levels jsonb;
  missing text[] := '{}'; reasons text[] := '{}';
  st text; certifiable text := null; estimated text := null; ai_used boolean := false;
  L text; s text; lvc jsonb; fails text[];
  lv_items int; lv_correct int; lv_acc numeric; sk_items int; sk_pend int; sk_obj int; sk_corr int; sk_acc numeric;
  cell_items int; cell_obj int; cell_corr int; cell_ai numeric;
begin
  if uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  select * into att from public.level_assessment_attempts where id = p_attempt and user_id = uid;
  if not found then raise exception 'attempt not found'; end if;
  if att.status <> 'in_progress' then return att.result; end if;

  drop table if exists pg_temp._u;
  create temporary table _u on commit drop as
  select i.item_key, i.level, i.skill, i.kind,
         (a.id is not null and not a.skipped and (i.kind = 'objective' or a.ai_scores is not null)) as answered,
         a.correct,
         case when a.ai_scores is not null then
           ((a.ai_scores->>'task')::numeric + (a.ai_scores->>'grammar')::numeric + (a.ai_scores->>'vocabulary')::numeric
            + (a.ai_scores->>'structure')::numeric + (a.ai_scores->>'coherence')::numeric) / 5 end as ai_avg
  from public.level_assessment_items i
  left join public.level_assessment_answers a on a.item_key = i.item_key and a.attempt_id = p_attempt;

  select exists (select 1 from _u where ai_avg is not null) into ai_used;

  skills := '{}'::jsonb;
  foreach s in array req loop
    select count(*) filter (where answered), count(*) filter (where not answered),
           count(*) filter (where answered and kind = 'objective'), count(*) filter (where answered and kind = 'objective' and correct)
      into sk_items, sk_pend, sk_obj, sk_corr from _u where skill = s;
    sk_acc := case when sk_obj > 0 then sk_corr::numeric / sk_obj end;
    if sk_items < min_items_skill or sk_pend > 0 then missing := missing || s; end if;
    skills := skills || jsonb_build_object(s, jsonb_build_object('items', sk_items, 'pending', sk_pend, 'correct', sk_corr, 'accuracy', sk_acc));
  end loop;
  st := case when cardinality(missing) = 0 then 'completed' else 'incomplete' end;
  if cardinality(missing) > 0 then reasons := array_append(reasons, 'missing or pending evidence: ' || array_to_string(missing, ', ')); end if;

  levels := '{}'::jsonb;
  foreach L in array lv loop
    select count(*) filter (where answered), count(*) filter (where answered and kind = 'objective' and correct)
      into lv_items, lv_correct from _u where level = L;
    lv_acc := case when lv_items > 0 then lv_correct::numeric / lv_items end;
    levels := levels || jsonb_build_object(L, jsonb_build_object('items', lv_items, 'correct', lv_correct, 'accuracy', lv_acc));
    if lv_items > 0 and lv_acc >= 0.5 then estimated := L; end if;
  end loop;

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
      if cardinality(fails) > 0 then reasons := array_append(reasons, 'stopped at ' || L); exit; end if;
      certifiable := L;
    end loop;
    if certifiable is null then reasons := array_append(reasons, 'no level meets every certification rule'); end if;
  end if;

  update public.level_assessment_attempts
     set status = 'completed', completed_at = now(),
         result = jsonb_build_object(
           'version', 'dk-level-v1', 'status', st, 'reasons', to_jsonb(reasons), 'missingSkills', to_jsonb(missing),
           'skills', skills, 'levels', levels, 'estimatedLevel', estimated, 'certifiableLevel', certifiable,
           'aiUnverified', ai_used, 'source', 'server')
   where id = p_attempt;
  return (select result from public.level_assessment_attempts where id = p_attempt);
end $$;

-- ============ ISSUANCE: administrators only ============
create or replace function public.admin_issue_level_certificate(p_attempt uuid, p_level text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  a public.level_assessment_attempts;
  cert_id uuid; holder text; seq bigint; why text;
  order_levels text[] := array['A1','A2','B1','B2','C1'];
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
    insert into public.certificates (certificate_no, verification_code, user_id, holder_name, kind, level, template_id, attempt_id, issued_by)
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

-- PUBLIC VERIFICATION: no sign-in. Returns the minimum: status, number, type, level, date, issuer and initials only.
create or replace function public.verify_certificate(p_code text)
returns table (certificate_no text, kind text, level text, title_de text, status text, issued_at timestamptz, issuer text, holder_initials text)
language sql stable security definer set search_path = public as $$
  select c.certificate_no, c.kind, c.level, t.title_de, c.status, c.issued_at,
         'Deutsch Kompass (Plattform-Zertifikat)'::text, public.certificate_initials(c.holder_name)
  from public.certificates c join public.certificate_templates t on t.id = c.template_id
  where c.verification_code = upper(btrim(p_code))
$$;

-- Privileges
revoke all on function public.level_start_attempt(text) from public;
revoke all on function public.level_next(uuid) from public;
revoke all on function public.level_submit_answer(uuid, text, integer) from public;
revoke all on function public.level_skip_item(uuid, text) from public;
revoke all on function public.level_describe_ai_task(uuid, text) from public;
revoke all on function public.level_store_ai_scores(uuid, uuid, text, text, jsonb, text) from public;
revoke all on function public.level_finalize_attempt(uuid) from public;
revoke all on function public.admin_issue_level_certificate(uuid, text) from public;
revoke all on function public.admin_revoke_certificate(uuid, text) from public;
revoke all on function public.admin_confirm_ai_review(uuid) from public;
grant execute on function public.level_start_attempt(text) to authenticated;
grant execute on function public.level_next(uuid) to authenticated;
grant execute on function public.level_submit_answer(uuid, text, integer) to authenticated;
grant execute on function public.level_skip_item(uuid, text) to authenticated;
grant execute on function public.level_describe_ai_task(uuid, text) to authenticated;
grant execute on function public.level_finalize_attempt(uuid) to authenticated;
grant execute on function public.admin_issue_level_certificate(uuid, text) to authenticated;
grant execute on function public.admin_revoke_certificate(uuid, text) to authenticated;
grant execute on function public.admin_confirm_ai_review(uuid) to authenticated;
grant execute on function public.level_store_ai_scores(uuid, uuid, text, text, jsonb, text) to service_role;
grant execute on function public.verify_certificate(text) to anon, authenticated;

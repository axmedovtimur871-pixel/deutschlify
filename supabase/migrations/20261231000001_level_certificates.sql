-- DEUTSCH KOMPASS platform certificates and the level assessment record.
-- ADDITIVE ONLY. No existing table, row, policy or progress is changed.
-- Certificates are issued by Deutsch Kompass. They are NOT Goethe-Institut, telc or governmental certificates.
-- Thresholds are configuration of the scoring logic (frontend/build/lvlcert_logic.js, version dk-level-v1).

-- 1) Assessment attempts (one student, one run of the AI level assessment)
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
  constraint completed_has_result check (status <> 'completed' or result is not null)
);
create index if not exists level_attempts_user_idx on public.level_assessment_attempts (user_id, started_at desc);

-- 2) Answers, one row per item per attempt (idempotent: a second answer to the same item is rejected)
create table if not exists public.level_assessment_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.level_assessment_attempts(id) on delete cascade,
  item_key text not null,
  level text not null check (level in ('A1','A2','B1','B2','C1')),
  skill text not null check (skill in ('grammar','vocabulary','reading','listening','writing','speaking')),
  kind text not null check (kind in ('objective','ai')),
  correct boolean,
  ai_scores jsonb,
  answered_at timestamptz not null default now(),
  unique (attempt_id, item_key)
);

-- 3) Certificate templates (design data, public read)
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

-- 4) Certificates. Clients never insert or update this table directly: only the functions below do.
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
-- Duplicate prevention: one valid certificate per student per level, per course and per achievement.
create unique index if not exists certificates_one_valid_level on public.certificates (user_id, level) where kind = 'level' and status = 'valid';
create unique index if not exists certificates_one_valid_course on public.certificates (user_id, course_key) where kind = 'course' and status = 'valid';
create unique index if not exists certificates_one_valid_achievement on public.certificates (user_id, achievement_key) where kind = 'achievement' and status = 'valid';
create index if not exists certificates_user_idx on public.certificates (user_id, issued_at desc);

-- 5) Audit log: every issuance, denial and revocation
create table if not exists public.certificate_audit_logs (
  id uuid primary key default gen_random_uuid(),
  certificate_id uuid references public.certificates(id) on delete set null,
  action text not null check (action in ('issued','issue_denied','revoked')),
  actor_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- RLS
alter table public.level_assessment_attempts enable row level security;
alter table public.level_assessment_answers enable row level security;
alter table public.certificate_templates enable row level security;
alter table public.certificates enable row level security;
alter table public.certificate_audit_logs enable row level security;

drop policy if exists attempts_own_select on public.level_assessment_attempts;
create policy attempts_own_select on public.level_assessment_attempts for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists attempts_own_insert on public.level_assessment_attempts;
create policy attempts_own_insert on public.level_assessment_attempts for insert with check (user_id = auth.uid());
drop policy if exists attempts_own_update on public.level_assessment_attempts;
create policy attempts_own_update on public.level_assessment_attempts for update
  using (user_id = auth.uid() and status = 'in_progress') with check (user_id = auth.uid());

drop policy if exists answers_own_select on public.level_assessment_answers;
create policy answers_own_select on public.level_assessment_answers for select using (
  exists (select 1 from public.level_assessment_attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.is_admin())));
drop policy if exists answers_own_insert on public.level_assessment_answers;
create policy answers_own_insert on public.level_assessment_answers for insert with check (
  exists (select 1 from public.level_assessment_attempts a where a.id = attempt_id and a.user_id = auth.uid() and a.status = 'in_progress'));

drop policy if exists templates_public_read on public.certificate_templates;
create policy templates_public_read on public.certificate_templates for select using (active or public.is_admin());
drop policy if exists templates_admin_write on public.certificate_templates;
create policy templates_admin_write on public.certificate_templates for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists certificates_own_select on public.certificates;
create policy certificates_own_select on public.certificates for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists audit_admin_select on public.certificate_audit_logs;
create policy audit_admin_select on public.certificate_audit_logs for select using (public.is_admin());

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

-- ADMIN ISSUANCE. Only administrators. Returns jsonb, never raises for a refusal, so every refused
-- attempt is written to the audit log (an exception would roll the audit row back).
-- Result: {"ok": true, "certificate_id": "..."} or {"ok": false, "reason": "..."}.
-- A certificate is never created from an estimate. Duplicates are refused by the unique index.
create or replace function public.admin_issue_level_certificate(p_attempt uuid, p_level text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  a public.level_assessment_attempts;
  cert_id uuid;
  holder text;
  seq bigint;
  order_levels text[] := array['A1','A2','B1','B2','C1'];
  certifiable text;
  why text;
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

-- ADMIN REVOCATION. Keeps the row; status becomes revoked with a reason. Audited.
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

-- PUBLIC VERIFICATION. Callable without sign-in. Returns only what a third party needs. No name, no user id.
create or replace function public.verify_certificate(p_code text)
returns table (certificate_no text, kind text, level text, title_de text, status text, issued_at timestamptz, issuer text)
language sql stable security definer set search_path = public as $$
  select c.certificate_no, c.kind, c.level, t.title_de, c.status, c.issued_at, 'Deutsch Kompass (Plattform-Zertifikat)'::text
  from public.certificates c join public.certificate_templates t on t.id = c.template_id
  where c.verification_code = upper(btrim(p_code))
$$;

revoke all on function public.admin_issue_level_certificate(uuid, text) from public;
revoke all on function public.admin_revoke_certificate(uuid, text) from public;
grant execute on function public.admin_issue_level_certificate(uuid, text) to authenticated;
grant execute on function public.admin_revoke_certificate(uuid, text) to authenticated;
grant execute on function public.verify_certificate(text) to anon, authenticated;
grant execute on function public.certificate_new_code() to authenticated;

-- Defence in depth: anonymous visitors cannot read these tables at all (public verification uses the function).
revoke all on public.certificates, public.certificate_audit_logs, public.level_assessment_attempts, public.level_assessment_answers from anon;

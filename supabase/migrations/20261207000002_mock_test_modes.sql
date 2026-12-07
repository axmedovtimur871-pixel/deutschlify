-- Mock Test rework: full mock vs single-skill practice, and saved section deadlines so that a
-- page reload resumes the same attempt with the correct remaining time.
-- Additive only: existing attempts keep their rows and become mode 'full'.
alter table public.exam_attempts
  add column if not exists mode text not null default 'full',
  add column if not exists skill text,
  add column if not exists deadlines jsonb not null default '{}'::jsonb;

alter table public.exam_attempts
  drop constraint if exists exam_attempts_mode_check;
alter table public.exam_attempts
  add constraint exam_attempts_mode_check check (mode in ('full', 'skill'));

alter table public.exam_attempts
  drop constraint if exists exam_attempts_skill_check;
alter table public.exam_attempts
  add constraint exam_attempts_skill_check check (skill is null or skill in ('lesen', 'hoeren', 'schreiben', 'sprechen'));

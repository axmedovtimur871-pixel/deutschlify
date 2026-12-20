-- Deutsch Kompass LMS foundation: groups, teachers, members, lesson plans,
-- live sessions, attendance, recordings, assignments and submissions.
-- Additive only: no existing table is altered. Roles come from profiles.role
-- (teacher/admin/super_admin) and public.is_admin(). Role changes stay guarded
-- by guard_role_change(); teacher assignment is stored in group_teachers instead.

-- ---------- groups ----------
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  description text,
  cefr_level text not null check (cefr_level in ('A1','A2','B1','B2','C1')),
  status text not null default 'active' check (status in ('active','archived')),
  schedule jsonb not null default '[]'::jsonb check (jsonb_typeof(schedule) = 'array'),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_teachers (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active','removed')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- ---------- lesson planning ----------
create table if not exists public.lesson_plans (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  objectives text[] not null default '{}',
  materials jsonb not null default '[]'::jsonb check (jsonb_typeof(materials) = 'array'),
  position integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  lesson_plan_id uuid references public.lesson_plans(id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  scheduled_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','live','ended','cancelled')),
  livekit_room text unique,
  started_at timestamptz,
  ended_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (session_id, user_id)
);

create table if not exists public.recordings (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  session_id uuid references public.live_sessions(id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  storage_path text not null unique,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- homework ----------
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  lesson_plan_id uuid references public.lesson_plans(id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  instructions text not null default '',
  due_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null default '' check (char_length(content) <= 10000),
  submitted_at timestamptz not null default now(),
  grade integer check (grade is null or grade between 0 and 100),
  feedback text,
  graded_at timestamptz,
  unique (assignment_id, user_id)
);

-- ---------- indexes ----------
create index if not exists groups_status_idx on public.groups(status);
create index if not exists group_teachers_user_idx on public.group_teachers(user_id);
create index if not exists group_members_user_idx on public.group_members(user_id) where status = 'active';
create index if not exists lesson_plans_group_idx on public.lesson_plans(group_id, position);
create index if not exists live_sessions_group_time_idx on public.live_sessions(group_id, scheduled_at);
create index if not exists attendance_user_idx on public.attendance(user_id);
create index if not exists recordings_group_idx on public.recordings(group_id, created_at desc);
create index if not exists assignments_group_idx on public.assignments(group_id, due_at);
create index if not exists submissions_user_idx on public.submissions(user_id);

-- ---------- membership helpers (security definer avoids RLS recursion) ----------
create or replace function public.is_group_member(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members m
                 where m.group_id = gid and m.user_id = auth.uid() and m.status = 'active');
$$;

create or replace function public.is_group_teacher(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_teachers t
                 where t.group_id = gid and t.user_id = auth.uid());
$$;

create or replace function public.can_see_group(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or public.is_group_teacher(gid) or public.is_group_member(gid);
$$;

create or replace function public.can_manage_group(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or public.is_group_teacher(gid);
$$;

revoke all on function public.is_group_member(uuid) from public, anon;
revoke all on function public.is_group_teacher(uuid) from public, anon;
revoke all on function public.can_see_group(uuid) from public, anon;
revoke all on function public.can_manage_group(uuid) from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.is_group_teacher(uuid) to authenticated;
grant execute on function public.can_see_group(uuid) to authenticated;
grant execute on function public.can_manage_group(uuid) to authenticated;

-- ---------- updated_at ----------
drop trigger if exists groups_set_updated on public.groups;
create trigger groups_set_updated before update on public.groups
  for each row execute function public.set_updated_at();
drop trigger if exists lesson_plans_set_updated on public.lesson_plans;
create trigger lesson_plans_set_updated before update on public.lesson_plans
  for each row execute function public.set_updated_at();

-- ---------- students may not change their own grade or feedback ----------
create or replace function public.guard_submission_grade()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.can_manage_group((select a.group_id from public.assignments a where a.id = new.assignment_id)) then
    new.grade := old.grade;
    new.feedback := old.feedback;
    new.graded_at := old.graded_at;
  end if;
  return new;
end $$;

drop trigger if exists submissions_guard_grade on public.submissions;
create trigger submissions_guard_grade before update on public.submissions
  for each row execute function public.guard_submission_grade();

-- ---------- RLS ----------
alter table public.groups enable row level security;
alter table public.group_teachers enable row level security;
alter table public.group_members enable row level security;
alter table public.lesson_plans enable row level security;
alter table public.live_sessions enable row level security;
alter table public.attendance enable row level security;
alter table public.recordings enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;

-- groups
create policy groups_select on public.groups for select to authenticated
  using (public.can_see_group(id));
create policy groups_admin_write on public.groups for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- group_teachers: admins manage; teachers see their co-teachers
create policy group_teachers_select on public.group_teachers for select to authenticated
  using (public.is_admin() or user_id = auth.uid() or public.is_group_teacher(group_id));
create policy group_teachers_admin_write on public.group_teachers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- group_members: admins manage; members see own row; teachers see their group
create policy group_members_select on public.group_members for select to authenticated
  using (public.is_admin() or user_id = auth.uid() or public.is_group_teacher(group_id));
create policy group_members_admin_write on public.group_members for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- lesson plans
create policy lesson_plans_select on public.lesson_plans for select to authenticated
  using (public.can_see_group(group_id));
create policy lesson_plans_manage on public.lesson_plans for all to authenticated
  using (public.can_manage_group(group_id)) with check (public.can_manage_group(group_id));

-- live sessions
create policy live_sessions_select on public.live_sessions for select to authenticated
  using (public.can_see_group(group_id));
create policy live_sessions_manage on public.live_sessions for all to authenticated
  using (public.can_manage_group(group_id)) with check (public.can_manage_group(group_id));

-- attendance: teachers see their group's attendance; students see and record only their own
create policy attendance_select on public.attendance for select to authenticated
  using (
    user_id = auth.uid() or public.is_admin() or public.can_manage_group(
      (select s.group_id from public.live_sessions s where s.id = session_id))
  );
create policy attendance_self_insert on public.attendance for insert to authenticated
  with check (
    user_id = auth.uid() and exists (
      select 1 from public.live_sessions s
      where s.id = session_id and s.status = 'live' and public.is_group_member(s.group_id))
  );
create policy attendance_self_update on public.attendance for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy attendance_manage on public.attendance for all to authenticated
  using (public.can_manage_group((select s.group_id from public.live_sessions s where s.id = session_id)))
  with check (public.can_manage_group((select s.group_id from public.live_sessions s where s.id = session_id)));

-- recordings
create policy recordings_select on public.recordings for select to authenticated
  using (public.can_see_group(group_id));
create policy recordings_manage on public.recordings for all to authenticated
  using (public.can_manage_group(group_id)) with check (public.can_manage_group(group_id));

-- assignments
create policy assignments_select on public.assignments for select to authenticated
  using (public.can_see_group(group_id));
create policy assignments_manage on public.assignments for all to authenticated
  using (public.can_manage_group(group_id)) with check (public.can_manage_group(group_id));

-- submissions: students submit and edit their own content; teachers read and grade
create policy submissions_select on public.submissions for select to authenticated
  using (
    user_id = auth.uid() or public.is_admin() or public.can_manage_group(
      (select a.group_id from public.assignments a where a.id = assignment_id))
  );
create policy submissions_self_insert on public.submissions for insert to authenticated
  with check (
    user_id = auth.uid() and exists (
      select 1 from public.assignments a
      where a.id = assignment_id and public.is_group_member(a.group_id))
  );
create policy submissions_self_update on public.submissions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy submissions_teacher_grade on public.submissions for update to authenticated
  using (public.can_manage_group((select a.group_id from public.assignments a where a.id = assignment_id)))
  with check (public.can_manage_group((select a.group_id from public.assignments a where a.id = assignment_id)));

-- anon has no access to any of these tables
revoke all on public.groups, public.group_teachers, public.group_members, public.lesson_plans,
  public.live_sessions, public.attendance, public.recordings, public.assignments, public.submissions
  from anon;

-- DEUTSCH KOMPASS · Personal Learning Assessment
-- Guests get a random token in their browser; rows are written only through the functions below.
-- Clients never read or write the tables directly, so one user cannot see another user's answers.

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  guest_token uuid,
  status text not null default 'in_progress' check (status in ('in_progress','completed')),
  step int not null default 0,
  answers jsonb not null default '{}'::jsonb,
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists assessments_user_idx on public.assessments(user_id, updated_at desc);

create table if not exists public.assessment_events (
  id bigserial primary key,
  assessment_id uuid references public.assessments(id) on delete cascade,
  kind text not null check (kind in ('start','step','skip','complete','login_prompt','leave')),
  step int,
  created_at timestamptz not null default now()
);
create index if not exists assessment_events_kind_idx on public.assessment_events(kind, created_at);

alter table public.assessments enable row level security;
alter table public.assessment_events enable row level security;

drop policy if exists assessments_owner_select on public.assessments;
create policy assessments_owner_select on public.assessments for select to authenticated using (user_id = auth.uid());

drop policy if exists assessment_events_admin_read on public.assessment_events;
create policy assessment_events_admin_read on public.assessment_events for select to authenticated using (public.is_admin());

create or replace function public.assessment_save(p_id uuid, p_token uuid, p_answers jsonb, p_step int, p_status text, p_result jsonb default null)
returns public.assessments language plpgsql security definer set search_path = public as $$
declare r public.assessments;
begin
  if p_token is null then raise exception 'token_required'; end if;
  if p_status not in ('in_progress','completed') then raise exception 'bad_status'; end if;
  if p_id is not null then
    update public.assessments a set
      answers = coalesce(p_answers, a.answers),
      step = coalesce(p_step, a.step),
      status = p_status,
      result = coalesce(p_result, a.result),
      updated_at = now(),
      completed_at = case when p_status = 'completed' then coalesce(a.completed_at, now()) else a.completed_at end
    where a.id = p_id and (a.guest_token = p_token or (auth.uid() is not null and a.user_id = auth.uid()))
    returning a.* into r;
    if found then return r; end if;
  end if;
  insert into public.assessments (user_id, guest_token, answers, step, status, result, completed_at)
  values (auth.uid(), p_token, coalesce(p_answers, '{}'::jsonb), coalesce(p_step, 0), p_status, p_result,
          case when p_status = 'completed' then now() end)
  returning * into r;
  return r;
end $$;

create or replace function public.assessment_load(p_id uuid, p_token uuid)
returns public.assessments language sql security definer set search_path = public stable as $$
  select a.* from public.assessments a
  where a.id = p_id and (a.guest_token = p_token or (auth.uid() is not null and a.user_id = auth.uid()))
  limit 1
$$;

-- After sign-up or log-in, a guest assessment is attached to the account (only once, only with the guest token).
create or replace function public.assessment_claim(p_id uuid, p_token uuid)
returns public.assessments language plpgsql security definer set search_path = public as $$
declare r public.assessments;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  update public.assessments a set user_id = auth.uid(), updated_at = now()
  where a.id = p_id and a.guest_token = p_token and a.user_id is null
  returning a.* into r;
  if not found then
    select a.* into r from public.assessments a where a.id = p_id and a.user_id = auth.uid();
  end if;
  return r;
end $$;

create or replace function public.assessment_latest()
returns public.assessments language sql security definer set search_path = public stable as $$
  select a.* from public.assessments a
  where a.user_id = auth.uid()
  order by (a.status = 'completed') desc, a.updated_at desc
  limit 1
$$;

create or replace function public.assessment_event(p_id uuid, p_token uuid, p_kind text, p_step int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.assessments a where a.id = p_id and (a.guest_token = p_token or (auth.uid() is not null and a.user_id = auth.uid()))) then
    return;
  end if;
  insert into public.assessment_events (assessment_id, kind, step) values (p_id, p_kind, p_step);
end $$;

revoke all on function public.assessment_save(uuid, uuid, jsonb, int, text, jsonb) from public;
revoke all on function public.assessment_load(uuid, uuid) from public;
revoke all on function public.assessment_claim(uuid, uuid) from public;
revoke all on function public.assessment_latest() from public;
revoke all on function public.assessment_event(uuid, uuid, text, int) from public;
grant execute on function public.assessment_save(uuid, uuid, jsonb, int, text, jsonb) to anon, authenticated;
grant execute on function public.assessment_load(uuid, uuid) to anon, authenticated;
grant execute on function public.assessment_claim(uuid, uuid) to authenticated;
grant execute on function public.assessment_latest() to authenticated;
grant execute on function public.assessment_event(uuid, uuid, text, int) to anon, authenticated;

-- Anonymous visitors may not claim or read "latest" (only signed-in users may).
revoke execute on function public.assessment_claim(uuid, uuid) from anon;
revoke execute on function public.assessment_latest() from anon;

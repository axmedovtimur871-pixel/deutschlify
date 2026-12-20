-- Students must not set grade/feedback when inserting a submission.
create or replace function public.guard_submission_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.can_manage_group((select a.group_id from public.assignments a where a.id = new.assignment_id)) then
    new.grade := null;
    new.feedback := null;
    new.graded_at := null;
  end if;
  return new;
end $$;

drop trigger if exists submissions_guard_insert on public.submissions;
create trigger submissions_guard_insert before insert on public.submissions
  for each row execute function public.guard_submission_insert();

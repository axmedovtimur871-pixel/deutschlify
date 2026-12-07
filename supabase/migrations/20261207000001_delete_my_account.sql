-- Self-service account deletion (Google Play requires an in-app way to delete an account).
--
-- Deletes ONLY the calling user (auth.uid()). Personal rows (profile, progress, vocabulary,
-- assessments, writing, exam attempts, notifications, ...) are removed by the existing
-- ON DELETE CASCADE rules on auth.users. Payment requests and subscriptions are removed too,
-- because they reference the user; this is disclosed to the user before they confirm.
--
-- Refused for staff accounts (admins, reviewers, content verifiers) so that review records
-- and admin audit trails are never orphaned. Other users are never touched.

create or replace function public.delete_my_account()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if exists (select 1 from public.profiles where id = uid and role in ('admin', 'super_admin'))
     or exists (select 1 from public.user_roles where user_id = uid)
     or exists (select 1 from public.expert_reviews where reviewer_id = uid)
     or exists (select 1 from public.payment_requests where reviewed_by = uid)
     or exists (select 1 from public.rubric_versions where reviewed_by = uid)
     or exists (select 1 from public.source_evidence where verified_by = uid)
     or exists (select 1 from public.wheel_campaigns where created_by = uid)
  then
    raise exception 'staff_account' using errcode = 'P0001';
  end if;

  delete from auth.users where id = uid;
  return jsonb_build_object('deleted', true);
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

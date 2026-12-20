-- Students (and anyone who can see the group) get the group's teacher names and active member count.
-- Returns no personal data beyond teacher names; the member list stays private.
create or replace function public.group_overview(gid uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.can_see_group(gid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'teachers', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', p.id, 'full_name', p.full_name) order by p.full_name nulls last)
      from public.group_teachers t join public.profiles p on p.id = t.user_id
      where t.group_id = gid), '[]'::jsonb),
    'member_count', (select count(*) from public.group_members m where m.group_id = gid and m.status = 'active')
  ) into result;
  return result;
end $$;

revoke all on function public.group_overview(uuid) from public, anon;
grant execute on function public.group_overview(uuid) to authenticated;

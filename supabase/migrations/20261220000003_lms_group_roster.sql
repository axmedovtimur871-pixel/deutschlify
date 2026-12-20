-- Teachers (and admins) can read the roster of a group they manage. Names are otherwise private to profiles RLS.
create or replace function public.group_roster(gid uuid)
returns table(user_id uuid, full_name text, email text, status text, joined_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_manage_group(gid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select m.user_id, p.full_name, p.email, m.status, m.joined_at
    from public.group_members m
    join public.profiles p on p.id = m.user_id
    where m.group_id = gid
    order by p.full_name nulls last, p.email;
end $$;

revoke all on function public.group_roster(uuid) from public, anon;
grant execute on function public.group_roster(uuid) to authenticated;

-- Course resource links are private to their creator, including existing links.
begin;
alter table public.course_resource_links enable row level security;
revoke all on public.course_resource_links from anon;
drop policy if exists private_course_resource_owner on public.course_resource_links;
create policy private_course_resource_owner on public.course_resource_links
  as restrictive for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.fde_session_ready()))
  with check (owner_id = (select auth.uid()) and (select public.fde_session_ready()));
commit;

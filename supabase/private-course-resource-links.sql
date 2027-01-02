-- Owners and admins can manage private links; shared links are readable by signed-in students.
begin;
alter table public.course_resource_links enable row level security;
alter table public.course_resource_links
  add column if not exists owner_shared boolean not null default false;
revoke all on public.course_resource_links from anon;
drop policy if exists private_course_resource_owner on public.course_resource_links;
drop policy if exists visible_resources on public.course_resource_links;
create policy visible_resources on public.course_resource_links
  for select to authenticated
  using (approved or owner_shared or owner_id = (select auth.uid()) or (select public.is_fde_admin()));
create policy private_course_resource_owner on public.course_resource_links
  as restrictive for all to authenticated
  using (
    (owner_id = (select auth.uid()) or owner_shared or (select public.is_fde_admin()))
    and (select public.fde_session_ready())
  )
  with check (
    (owner_id = (select auth.uid()) or (select public.is_fde_admin()))
    and (select public.fde_session_ready())
  );
commit;

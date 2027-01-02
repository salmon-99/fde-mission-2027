-- Shared links are readable by signed-in students; write access stays with
-- the owner or an admin.
begin;
alter table public.course_resource_links enable row level security;
alter table public.course_resource_links
  add column if not exists owner_shared boolean not null default false;
revoke all on public.course_resource_links from anon;

drop policy if exists private_course_resource_owner on public.course_resource_links;
drop policy if exists course_resource_links_read_scope on public.course_resource_links;
drop policy if exists course_resource_links_insert_scope on public.course_resource_links;
drop policy if exists course_resource_links_update_scope on public.course_resource_links;
drop policy if exists course_resource_links_delete_scope on public.course_resource_links;
drop policy if exists visible_resources on public.course_resource_links;

create policy visible_resources on public.course_resource_links
  for select to authenticated
  using (approved or owner_shared or owner_id = (select auth.uid()) or (select public.is_fde_admin()));

create policy course_resource_links_read_scope on public.course_resource_links
  as restrictive for select to authenticated
  using (
    (approved or owner_shared or owner_id = (select auth.uid()) or (select public.is_fde_admin()))
    and (select public.fde_session_ready())
  );
create policy course_resource_links_insert_scope on public.course_resource_links
  as restrictive for insert to authenticated
  with check (
    (owner_id = (select auth.uid()) or (select public.is_fde_admin()))
    and (select public.fde_session_ready())
  );
create policy course_resource_links_update_scope on public.course_resource_links
  as restrictive for update to authenticated
  using (
    (owner_id = (select auth.uid()) or (select public.is_fde_admin()))
    and (select public.fde_session_ready())
  )
  with check (
    (owner_id = (select auth.uid()) or (select public.is_fde_admin()))
    and (select public.fde_session_ready())
  );
create policy course_resource_links_delete_scope on public.course_resource_links
  as restrictive for delete to authenticated
  using (
    (owner_id = (select auth.uid()) or (select public.is_fde_admin()))
    and (select public.fde_session_ready())
  );
commit;

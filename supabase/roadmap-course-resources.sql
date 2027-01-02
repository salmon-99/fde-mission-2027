-- Enable all Study Materials link categories and shared course visibility.
-- Students may read shared or approved links; only owners and admins may write.
begin;
alter table public.course_resource_links
  add column if not exists creator_name text,
  add column if not exists owner_shared boolean not null default false;

alter table public.course_resource_links
  drop constraint if exists course_resource_links_category_check;
alter table public.course_resource_links
  add constraint course_resource_links_category_check
  check (category in ('Channels','Notebooks','PDFs','Videos','Links','Instagram','Roadmap'));

alter table public.course_resource_links
  drop constraint if exists course_resource_links_creator_name_check;
alter table public.course_resource_links
  add constraint course_resource_links_creator_name_check
  check (creator_name is null or char_length(trim(creator_name)) between 1 and 100);

grant insert(owner_shared,creator_name),
  update(title,subject,category,url,owner_shared,creator_name)
  on public.course_resource_links to authenticated;

drop policy if exists visible_resources on public.course_resource_links;
drop policy if exists private_course_resource_owner on public.course_resource_links;
drop policy if exists course_resource_links_read_scope on public.course_resource_links;
drop policy if exists course_resource_links_insert_scope on public.course_resource_links;
drop policy if exists course_resource_links_update_scope on public.course_resource_links;
drop policy if exists course_resource_links_delete_scope on public.course_resource_links;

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

notify pgrst,'reload schema';
commit;

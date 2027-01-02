-- Separate self-reported classes from the official register.
create table public.personal_attendance (like public.class_attendance including constraints including indexes);
alter table public.personal_attendance add foreign key(student) references auth.users(id) on delete cascade,
 add check(class_day <= (now() at time zone 'Asia/Kolkata')::date);
alter table public.personal_attendance enable row level security;
revoke all on public.personal_attendance from public,anon,authenticated;
grant select,insert,update on public.personal_attendance to authenticated;
create policy personal_only on public.personal_attendance to authenticated
 using(student=(select auth.uid()) and (select public.fde_session_ready()))
 with check(student=(select auth.uid()) and (select public.fde_session_ready()));

alter table public.study_materials add column owner_shared boolean not null default false;
alter table public.course_resource_links add column owner_shared boolean not null default false;
grant insert(owner_shared,creator_name),update(title,subject,category,url,owner_shared,creator_name) on public.course_resource_links to authenticated;
grant update(title,subject,category,file_size,content_type,storage_path,owner_shared) on public.study_materials to authenticated;
create policy shared_files on public.study_materials for select to authenticated using(owner_shared and (select public.fde_session_ready()));
create policy shared_links on public.course_resource_links for select to authenticated using(owner_shared and (select public.fde_session_ready()));
create policy shared_file_bytes on storage.objects for select to authenticated using(
 bucket_id='fde-study-materials' and (select public.fde_session_ready()) and exists(
 select 1 from public.study_materials m where m.storage_path=objects.name and m.owner_shared));
create policy edit_own_files on public.study_materials for update to authenticated
 using(owner_id=(select auth.uid()) and (select public.fde_session_ready()))
 with check(owner_id=(select auth.uid()) and (select public.fde_session_ready()));
create policy edit_own_links on public.course_resource_links for update to authenticated
 using(owner_id=(select auth.uid()) and (select public.fde_session_ready()))
 with check(owner_id=(select auth.uid()) and (select public.fde_session_ready()));

-- A changed resource must not carry the previous admin approval badge.
create function public.resource_edit_guard() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_table_name='course_resource_links' then
  if new.approved is distinct from old.approved and public.is_fde_admin() is not true then
   raise exception 'Admin approval only' using errcode='42501';
  end if;
  if (to_jsonb(new)-'approved') is distinct from (to_jsonb(old)-'approved') then new.approved:=false; end if;
 elsif (to_jsonb(new)-'approved_at') is distinct from (to_jsonb(old)-'approved_at') then
  new.approved_at:=null;
 end if;
 return new;
end $$;
revoke all on function public.resource_edit_guard() from public,anon,authenticated;
create trigger resource_edit_guard before update on public.study_materials for each row execute function public.resource_edit_guard();
create trigger resource_edit_guard before update on public.course_resource_links for each row execute function public.resource_edit_guard();
notify pgrst,'reload schema';
create policy ready_file_share on public.study_materials as restrictive for insert to authenticated
 with check(not owner_shared or (select public.fde_session_ready()));
create policy ready_link_share on public.course_resource_links as restrictive for insert to authenticated
 with check(not owner_shared or (select public.fde_session_ready()));
create policy report_student_material on public.study_material_reports for insert to authenticated
 with check(reporter_id=(select auth.uid()) and resolved_at is null and (select public.fde_session_ready())
 and exists(select 1 from public.study_materials m where m.id=study_material_reports.material_id and m.owner_shared));

-- Safe permissions refresh for an existing FDE Mission deployment.
-- For initial setup run setup.sql, admin-dashboard.sql, then study-material-approval.sql FIRST.
-- This refresh deliberately preserves approval, student-sharing, and upload-cleanup policies.
begin;

do $$
begin
  if to_regprocedure('public.is_fde_admin()') is null
     or not exists (
       select 1 from information_schema.columns
       where table_schema='public' and table_name='study_materials' and column_name='approved_at'
     ) then
    raise exception 'Apply admin-dashboard.sql and study-material-approval.sql before this refresh.';
  end if;
end $$;

drop policy if exists "Signed-in users can read study materials" on public.study_materials;
drop policy if exists "Users can read study materials" on public.study_materials;
drop policy if exists "Admin manages study materials" on public.study_materials;
drop policy if exists "Users read their own material rows" on public.study_materials;
create policy "Users read their own material rows"
on public.study_materials for select to authenticated
using (owner_id = (select auth.uid()) or approved_at is not null or (select public.is_fde_admin()));

drop policy if exists "Users insert their own material rows" on public.study_materials;
create policy "Users insert their own material rows"
on public.study_materials for insert to authenticated
with check (owner_id = (select auth.uid()) and approved_at is null);

drop policy if exists "Users delete their own material rows" on public.study_materials;
drop policy if exists "Admin deletes material rows" on public.study_materials;
create policy "Admin deletes material rows"
on public.study_materials for delete to authenticated
using ((select public.is_fde_admin()));

drop policy if exists "Users read own study files" on storage.objects;
create policy "Users read own study files"
on storage.objects for select to authenticated
using (
  bucket_id = 'fde-study-materials' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select public.is_fde_admin())
    or exists (select 1 from public.study_materials m
               where m.storage_path = storage.objects.name and m.approved_at is not null)
  )
);

drop policy if exists "Users delete own study files" on storage.objects;
drop policy if exists "Admin deletes study files" on storage.objects;
create policy "Admin deletes study files"
on storage.objects for delete to authenticated
using (bucket_id = 'fde-study-materials' and (select public.is_fde_admin()));

commit;

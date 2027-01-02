-- FDE Mission 2027: admin-only delete access for study materials.
-- Run AFTER supabase/admin-dashboard.sql in Supabase Dashboard → SQL Editor.
-- Regular users keep read/upload access to their own files. Any enabled admin
-- recognized by public.is_fde_admin() can read/delete all material rows/files.
-- This keeps delegated-admin permissions consistent with the admin dashboard.

revoke all privileges on table public.study_materials from anon;
grant select, insert, delete on table public.study_materials to authenticated;

drop policy if exists "Signed-in users can read study materials" on public.study_materials;
drop policy if exists "Users can read study materials" on public.study_materials;
drop policy if exists "Admin manages study materials" on public.study_materials;

drop policy if exists "Users read their own material rows" on public.study_materials;
create policy "Users read their own material rows"
on public.study_materials for select to authenticated
using (
  owner_id = (select auth.uid())
  or public.is_fde_admin()
);

drop policy if exists "Users insert their own material rows" on public.study_materials;
create policy "Users insert their own material rows"
on public.study_materials for insert to authenticated
with check (owner_id = (select auth.uid()));

drop policy if exists "Users delete their own material rows" on public.study_materials;
drop policy if exists "Admin deletes material rows" on public.study_materials;
create policy "Admin deletes material rows"
on public.study_materials for delete to authenticated
using (lower(coalesce((select auth.jwt() ->> 'email'),'')) = 'salmonpamidi57@gmail.com');

drop policy if exists "Users read own study files" on storage.objects;
create policy "Users read own study files"
on storage.objects for select to authenticated
using (
  bucket_id = 'fde-study-materials'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or lower(coalesce((select auth.jwt() ->> 'email'),'')) = 'salmonpamidi57@gmail.com'
  )
);

drop policy if exists "Users upload own study files" on storage.objects;
create policy "Users upload own study files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'fde-study-materials'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users delete own study files" on storage.objects;
drop policy if exists "Admin deletes study files" on storage.objects;
create policy "Admin deletes study files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'fde-study-materials'
  and lower(coalesce((select auth.jwt() ->> 'email'),'')) = 'salmonpamidi57@gmail.com'
);

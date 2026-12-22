-- Run after admin-dashboard.sql and placement-tools.sql. Moderation triggers attach to installed modules.
begin;
create table if not exists public.student_profiles (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 100),
 education text,skills text,portfolio text,github text,linkedin text
);
alter table public.student_profiles enable row level security;
revoke all on public.student_profiles from public,anon,authenticated;
grant select,insert,update on public.student_profiles to authenticated;
drop policy if exists own_profile on public.student_profiles;
create policy own_profile on public.student_profiles to authenticated
 using(user_id=auth.uid()) with check(user_id=auth.uid());

create table if not exists public.mentor_assignments (
 student_id uuid primary key references auth.users(id) on delete cascade,
 mentor_id uuid not null references auth.users(id) on delete cascade,
 check(student_id<>mentor_id)
);
create table if not exists public.placement_audit (
 id bigint generated always as identity primary key,
 actor uuid default auth.uid(), event text not null, target text, created_at timestamptz default now()
);
alter table public.mentor_assignments enable row level security;
alter table public.placement_audit enable row level security;
revoke all on public.mentor_assignments,public.placement_audit from public,anon,authenticated;
grant select,insert,update,delete on public.mentor_assignments to authenticated;
grant select on public.placement_audit to authenticated;
grant execute on function public.is_fde_admin() to authenticated;
drop policy if exists admin_assign on public.mentor_assignments;
create policy admin_assign on public.mentor_assignments to authenticated
 using(public.is_fde_admin()) with check(public.is_fde_admin());
drop policy if exists admin_history on public.placement_audit;
create policy admin_history on public.placement_audit for select to authenticated using(public.is_fde_admin());

create or replace function public.mentor_student_summary()
returns table(student text,skills text,completed bigint,attempts integer,updated_at timestamptz)
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(s.name,u.email::text),s.skills,
   (select count(*) from jsonb_each(case when jsonb_typeof(p.payload->'codingPractice')='object'
     then p.payload->'codingPractice' else '{}'::jsonb end) x where x.value='true'::jsonb),
   case when jsonb_typeof(p.payload->'readinessAttempts')='array' then jsonb_array_length(p.payload->'readinessAttempts') else 0 end,p.updated_at
 from public.mentor_assignments a join auth.users u on u.id=a.student_id
 left join public.student_profiles s on s.user_id=u.id
 left join public.user_progress p on p.user_id=u.id
 where a.mentor_id=auth.uid() and not exists (
   select 1 from public.app_user_controls c where c.user_id=auth.uid() and not c.is_enabled);
$$;
revoke all on function public.mentor_student_summary() from public,anon;
grant execute on function public.mentor_student_summary() to authenticated;

create or replace function public.log_placement_moderation()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare
 item jsonb;
 detail text;
begin
 if tg_op='DELETE' then item:=to_jsonb(old); else item:=to_jsonb(new); end if;
 detail:=tg_table_name||' '||lower(tg_op);
 if tg_table_name='app_user_controls' then
   detail:=detail||' '||(item->>'app_role')||' enabled='||(item->>'is_enabled');
 elsif tg_table_name='mentor_assignments' then
   detail:=detail||' mentor='||(item->>'mentor_id');
 elsif tg_table_name='interview_experiences' then
   detail:=detail||' published='||(item->>'published');
 end if;
 insert into public.placement_audit(event,target) values (detail,coalesce(item->>'id',item->>'student_id',item->>'user_id'));
 return null;
end;
$$;
revoke all on function public.log_placement_moderation() from public,anon,authenticated;
create or replace function public.admin_remove_forum_post(p_id uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $remove_post$
begin
 if not public.is_fde_admin() then raise exception 'Admin access required' using errcode='42501'; end if;
 delete from public.placement_forum where id=p_id;
end;
$remove_post$;
revoke all on function public.admin_remove_forum_post(uuid) from public,anon;
grant execute on function public.admin_remove_forum_post(uuid) to authenticated;

do $install_triggers$
declare rel text;
begin
 foreach rel in array array['mentor_assignments','app_user_controls','admin_announcements','study_materials','study_material_reports','interview_experiences','placement_drives','placement_forum'] loop
   if to_regclass('public.'||rel) is not null then
     execute format('drop trigger if exists placement_moderation_log on public.%I',rel);
     execute format('create trigger placement_moderation_log after %s on public.%I for each row execute function public.log_placement_moderation()',
       case when rel in ('study_materials','study_material_reports','interview_experiences','placement_forum') then 'update or delete' else 'insert or update or delete' end,rel);
   end if;
 end loop;
end;
$install_triggers$;
notify pgrst,'reload schema';
commit;
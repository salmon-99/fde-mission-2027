-- Apply after admin-dashboard.sql, drive-eligibility.sql and student-workspace.sql.
begin;
alter table public.placement_drives add column if not exists max_backlogs integer check(max_backlogs between 0 and 100);

create or replace function public.fde_session_ready()
returns boolean language sql stable security definer set search_path=pg_catalog as $ready$
 select auth.uid() is not null and (
   coalesce(auth.jwt()->>'aal','')='aal2' or not exists(
     select 1 from auth.mfa_factors f where f.user_id=auth.uid() and f.status='verified' and f.factor_type='totp'
   )
 ) and not exists(select 1 from public.app_user_controls c where c.user_id=auth.uid() and not c.is_enabled);
$ready$;
revoke all on function public.fde_session_ready() from public,anon;
grant execute on function public.fde_session_ready() to authenticated;

create or replace function public.is_fde_admin()
returns boolean language sql stable security definer set search_path=pg_catalog as $admin$
 select public.fde_session_ready() and (
   exists(select 1 from auth.users u where u.id=auth.uid() and lower(u.email)='salmonpamidi57@gmail.com' and u.email_confirmed_at is not null)
   or exists(select 1 from public.app_user_controls c where c.user_id=auth.uid() and c.app_role='admin' and c.is_enabled)
 );
$admin$;

create table if not exists public.project_submissions(
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null default auth.uid() references auth.users on delete cascade,
 mentor_id uuid not null references auth.users on delete cascade,
 title text not null check(length(trim(title)) between 1 and 150),
 repository text not null check(repository ~ '^https://github[.]com/[^/[:space:]]+/[^[:space:]]+$'),
 demo text check(demo is null or demo ~ '^https://[^[:space:]]+$'),
 submitted_at timestamptz not null default now(),
 score integer check(score between 0 and 100),
 comments text check(length(comments)<=3000)
);
create table if not exists public.student_ratings(
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null default auth.uid() references auth.users on delete cascade,
 category text not null check(category in ('Course','Mentor')),
 subject text not null check(length(trim(subject)) between 1 and 200),
 rating integer not null check(rating between 1 and 5),
 feedback text not null check(length(trim(feedback)) between 1 and 2000),
 created_at timestamptz not null default now()
);
alter table public.project_submissions enable row level security;
alter table public.student_ratings enable row level security;
revoke all on public.project_submissions,public.student_ratings from public,anon,authenticated;
grant select,update(score,comments) on public.project_submissions to authenticated;
grant select,insert(category,subject,rating,feedback) on public.student_ratings to authenticated;
drop policy if exists view_project on public.project_submissions;
create policy view_project on public.project_submissions for select to authenticated using(public.fde_session_ready() and
 (student_id=auth.uid() or (mentor_id=auth.uid() and student_id in(select id from public.assigned_students()))));
drop policy if exists grade_project on public.project_submissions;
create policy grade_project on public.project_submissions for update to authenticated
 using(public.fde_session_ready() and mentor_id=auth.uid() and student_id in(select id from public.assigned_students()))
 with check(score is not null and length(trim(coalesce(comments,'')))>0);
drop policy if exists ratings_read on public.student_ratings;
create policy ratings_read on public.student_ratings for select to authenticated using(public.fde_session_ready() and (student_id=auth.uid() or public.is_fde_admin()));
drop policy if exists ratings_add on public.student_ratings;
create policy ratings_add on public.student_ratings for insert to authenticated with check(public.fde_session_ready() and student_id=auth.uid());

create or replace function public.send_project(p_title text,p_repo text,p_demo text)
returns void language plpgsql security definer set search_path=pg_catalog as $project$
begin
 insert into public.project_submissions(student_id,mentor_id,title,repository,demo)
 select a.student_id,a.mentor_id,trim(p_title),trim(p_repo),nullif(trim(p_demo),'')
 from public.mentor_assignments a where a.student_id=auth.uid() and public.fde_session_ready();
 if not found then raise exception 'Sign in and check your mentor assignment.'; end if;
end;
$project$;

create or replace function public.my_recent_events()
returns table(activity text,occurred_at timestamptz) language sql stable security definer set search_path=pg_catalog as $events$
 select e.activity,e.occurred_at from (
   select a.event_type as activity,a.occurred_at from public.admin_auth_activity a where a.user_id=auth.uid()
   union all
   select concat_ws(' · ',nullif(v.page_name,''),nullif(v.action_label,''),v.event_type),v.occurred_at
   from public.user_activity_events v where v.user_id=auth.uid()
 ) e where public.fde_session_ready() order by e.occurred_at desc limit 12;
$events$;

create or replace function public.admin_export_sections(p_sections text[])
returns jsonb language plpgsql security definer set search_path=pg_catalog as $export$
declare result jsonb:='{}'; section text; records jsonb;
begin
 if not public.is_fde_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 foreach section in array p_sections loop
   case section
     when 'drives' then select jsonb_agg(to_jsonb(d)) into records from public.placement_drives d;
     when 'announcements' then select jsonb_agg(to_jsonb(a)) into records from public.admin_announcements a;
     when 'feedback' then select jsonb_agg(to_jsonb(f)) into records from public.student_ratings f;
     when 'assignments' then select jsonb_agg(to_jsonb(m)) into records from public.mentor_assignments m;
     else raise exception 'Unsupported export section';
   end case;
   result:=result||jsonb_build_object(section,coalesce(records,'[]'::jsonb));
 end loop;
 insert into public.placement_audit(event,target) values('Admin JSON export',array_to_string(p_sections,', '));
 return result;
end;
$export$;
revoke all on function public.send_project(text,text,text),public.my_recent_events(),public.admin_export_sections(text[]) from public,anon;
grant execute on function public.send_project(text,text,text),public.my_recent_events(),public.admin_export_sections(text[]) to authenticated;
notify pgrst,'reload schema';
commit;

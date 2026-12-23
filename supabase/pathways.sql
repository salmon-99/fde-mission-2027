begin;
create table if not exists public.path_resumes(
 id uuid primary key default gen_random_uuid(), owner uuid not null default auth.uid() references auth.users on delete cascade,
 title text not null check(length(trim(title)) between 1 and 90),
 template text not null check(template in ('Executive','Classic','Coastal')),
 body text not null check(length(trim(body)) between 1 and 25000),created timestamptz not null default now()
);
create index if not exists path_version_owner on public.path_resumes(owner,created desc);
create table if not exists public.path_teams(
 team uuid references public.study_circles(id) on delete cascade,
 member uuid default auth.uid() references auth.users on delete cascade,
 nickname text not null check(length(trim(nickname)) between 1 and 40),
 primary key(team,member),unique(team,nickname)
);
create table if not exists public.path_monthly(
 period date primary key, generated timestamptz not null default now(), totals jsonb not null
);
alter table public.path_resumes enable row level security;
alter table public.path_teams enable row level security;
alter table public.path_monthly enable row level security;
revoke all on public.path_resumes,public.path_teams,public.path_monthly from public,anon,authenticated;
grant select,delete on public.path_resumes,public.path_teams to authenticated;
grant insert(title,template,body) on public.path_resumes to authenticated;
grant insert(team,nickname) on public.path_teams to authenticated;
grant select on public.path_monthly to authenticated;
drop policy if exists private_resume on public.path_resumes;
create policy private_resume on public.path_resumes to authenticated
 using(owner=(select auth.uid()) and (select public.fde_session_ready()))
 with check(owner=(select auth.uid()) and (select public.fde_session_ready()));
drop policy if exists own_team on public.path_teams;
create policy own_team on public.path_teams to authenticated
 using(member=(select auth.uid()) and (select public.fde_session_ready()))
 with check(member=(select auth.uid()) and (select public.fde_session_ready()) and exists(
 select from public.circle_members c where c.circle_id=team and c.user_id=(select auth.uid())));
drop policy if exists monthly_admin on public.path_monthly;
create policy monthly_admin on public.path_monthly for select to authenticated using((select public.is_fde_admin()) and (select public.fde_session_ready()));

create or replace function public.path_leave_circle() returns trigger language plpgsql security definer set search_path=pg_catalog as $f$
begin
 delete from public.path_teams where team=old.circle_id and member=old.user_id;
 return old;
end;
$f$;
revoke all on function public.path_leave_circle() from public,anon,authenticated;
drop trigger if exists path_leave on public.circle_members;
create trigger path_leave after delete on public.circle_members for each row execute function public.path_leave_circle();

create or replace function public.path_scores(p_team uuid) returns table(nickname text,minutes bigint)
language sql stable security definer set search_path=pg_catalog as $f$
 with week as (select date_trunc('week',now() at time zone 'Asia/Kolkata')::date as start_day)
 select t.nickname,coalesce(sum(l.minutes),0)::bigint
 from public.path_teams t cross join week w
 join public.circle_members c on c.circle_id=t.team and c.user_id=t.member
 left join public.study_focus_log l on l.student=t.member and l.study_date between w.start_day and w.start_day+6
 and l.finished_at<=now()
 where t.team=p_team and public.fde_session_ready() and exists(
 select from public.circle_members m where m.circle_id=p_team and m.user_id=auth.uid())
 group by t.member,t.nickname order by 2 desc,1
$f$;
revoke all on function public.path_scores(uuid) from public,anon;
grant execute on function public.path_scores(uuid) to authenticated;

create or replace function public.path_capture_month() returns void language sql security definer set search_path=pg_catalog as $f$
 with bounds as (select date_trunc('month',now() at time zone 'Asia/Kolkata')::date as stop),
 stats as (
 select c.department,count(*) as applications,count(distinct a.student) as applicants,
 count(*) filter(where a.result='Selected') as offers,count(distinct a.student) filter(where a.response='Accepted') as accepted
 from public.campus_applications a join public.campus_students s on s.student=a.student
 join public.campus_cohorts c on c.id=s.cohort cross join bounds b
 where a.registered_at >= ((b.stop-interval '1 month') at time zone 'Asia/Kolkata')
 and a.registered_at < (b.stop::timestamp at time zone 'Asia/Kolkata') group by c.department)
 insert into public.path_monthly(period,totals)
 select (b.stop-interval '1 month')::date,coalesce((select jsonb_agg(to_jsonb(s) order by department) from stats s),'[]'::jsonb)
 from bounds b on conflict(period) do nothing
$f$;
revoke all on function public.path_capture_month() from public,anon,authenticated;
select public.path_capture_month();
-- First day of each month, 01:30 UTC (07:00 IST).
select cron.schedule('fde-path-monthly','30 1 1 * *','select public.path_capture_month()');
notify pgrst,'reload schema';
commit;

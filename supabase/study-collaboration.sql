-- Apply after placement-tools.sql, mentor-tools.sql and student-workspace.sql.
begin;
create table if not exists public.group_focus_sessions (
 id uuid primary key default gen_random_uuid(),
 circle_id uuid not null references public.study_circles(id) on delete cascade,
 goal text not null check(length(trim(goal)) between 1 and 200),
 started_at timestamptz not null default now(),
 minutes integer not null check(minutes between 5 and 120)
);
create index if not exists focus_circle_start on public.group_focus_sessions(circle_id,started_at desc);
create table if not exists public.resume_submissions (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 mentor_id uuid not null references auth.users(id) on delete cascade,
 version_name text not null check(length(version_name) between 1 and 40),
 resume_text text not null check(length(trim(resume_text)) between 1 and 18000),
 submitted_at timestamptz not null default now(),
 decision text not null default 'Pending' check(decision in ('Pending','Approved','Changes requested')),
 feedback text check(length(feedback)<=3000)
);
create table if not exists public.student_broadcasts (
 id uuid primary key default gen_random_uuid(),
 recipient uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 120),
 message text not null check(length(trim(message)) between 1 and 2000),
 created_at timestamptz not null default now(),
 is_read boolean not null default false
);
create index if not exists broadcast_recipient_time on public.student_broadcasts(recipient,created_at desc);
alter table public.group_focus_sessions enable row level security;
alter table public.resume_submissions enable row level security;
alter table public.student_broadcasts enable row level security;
revoke all on public.group_focus_sessions,public.resume_submissions,public.student_broadcasts from public,anon,authenticated;
grant select on public.group_focus_sessions to authenticated;
grant select,update(decision,feedback) on public.resume_submissions to authenticated;
grant select,update(is_read) on public.student_broadcasts to authenticated;
drop policy if exists focus_members on public.group_focus_sessions;
create policy focus_members on public.group_focus_sessions for select to authenticated
 using(circle_id in(select m.circle_id from public.circle_members m where m.user_id=auth.uid()));
drop policy if exists submission_visibility on public.resume_submissions;
create policy submission_visibility on public.resume_submissions for select to authenticated
 using(student_id=auth.uid() or (mentor_id=auth.uid() and student_id in(select id from public.assigned_students())));
drop policy if exists assigned_review on public.resume_submissions;
create policy assigned_review on public.resume_submissions for update to authenticated
 using(mentor_id=auth.uid() and student_id in(select id from public.assigned_students()))
 with check(mentor_id=auth.uid() and student_id in(select id from public.assigned_students()) and decision in ('Approved','Changes requested') and length(trim(coalesce(feedback,'')))>0);
drop policy if exists own_broadcasts on public.student_broadcasts;
create policy own_broadcasts on public.student_broadcasts to authenticated
 using(recipient=auth.uid()) with check(recipient=auth.uid());

create or replace function public.begin_group_focus(p_circle uuid,p_goal text,p_minutes integer)
returns void language plpgsql security definer set search_path=pg_catalog as $start$
begin
 perform 1 from public.study_circles s join public.circle_members m on m.circle_id=s.id
 where s.id=p_circle and m.user_id=auth.uid() for update of s;
 if not found then raise exception 'Join this group first'; end if;
 if exists(select 1 from public.group_focus_sessions f where f.circle_id=p_circle
 and f.started_at+make_interval(mins=>f.minutes)>now()) then raise exception 'A session is already active'; end if;
 insert into public.group_focus_sessions(circle_id,goal,minutes) values(p_circle,trim(p_goal),p_minutes);
end;
$start$;

create or replace function public.request_resume_review(p_version text,p_text text)
returns void language plpgsql security definer set search_path=pg_catalog as $submit$
begin
 insert into public.resume_submissions(mentor_id,student_id,version_name,resume_text)
 select a.mentor_id,a.student_id,p_version,p_text from public.mentor_assignments a where a.student_id=auth.uid();
 if not found then raise exception 'An administrator must assign you a mentor first'; end if;
end;
$submit$;

create or replace function public.broadcast_to_students(p_users uuid[],p_groups uuid[],p_title text,p_message text)
returns integer language plpgsql security definer set search_path=pg_catalog as $broadcast$
declare sent integer;
begin
 if not public.is_fde_admin() then raise exception 'Admin access required' using errcode='42501'; end if;
 insert into public.student_broadcasts(recipient,title,message)
 select u.id,trim(p_title),trim(p_message) from auth.users u
 left join public.app_user_controls c on c.user_id=u.id
 where coalesce(c.is_enabled,true) and (u.id=any(p_users) or u.id in
 (select m.user_id from public.circle_members m where m.circle_id=any(p_groups)));
 get diagnostics sent = row_count;
 if sent=0 then raise exception 'Select at least one active recipient or group with members'; end if;
 insert into public.placement_audit(event,target) values('Targeted broadcast',sent::text||' recipients');
 return sent;
end;
$broadcast$;

create or replace function public.challenge_period_rankings(p_period text)
returns table(nickname text,days_completed bigint,points bigint)
language sql stable security definer set search_path=pg_catalog as $rank$
 with bounds as (select (now() at time zone 'Asia/Kolkata')::date as today)
 select a.nickname,count(k.key),count(k.key)*10
 from public.practice_aliases a join public.user_progress p on p.user_id=a.user_id
 cross join bounds b
 cross join lateral jsonb_each(case when jsonb_typeof(p.payload->'challengeDays')='object'
 then p.payload->'challengeDays' else '{}'::jsonb end) k
 where auth.uid() is not null and k.value='true'::jsonb
 and k.key ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
 and k.key between to_char(date_trunc(case when p_period='month' then 'month' else 'week' end,b.today::timestamp),'YYYY-MM-DD')
 and to_char(b.today,'YYYY-MM-DD')
 group by a.nickname order by 2 desc,1;
$rank$;
revoke all on function public.begin_group_focus(uuid,text,integer),public.request_resume_review(text,text),public.broadcast_to_students(uuid[],uuid[],text,text),public.challenge_period_rankings(text) from public,anon;
grant execute on function public.begin_group_focus(uuid,text,integer),public.request_resume_review(text,text),public.broadcast_to_students(uuid[],uuid[],text,text),public.challenge_period_rankings(text) to authenticated;
notify pgrst,'reload schema';
commit;

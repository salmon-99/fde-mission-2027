-- Run after Workshop and delivery.sql. No outbound email is enabled by default.
begin;
alter table public.pro_runs add column if not exists cpu_ms numeric,add column if not exists peak_kb integer;
create table if not exists public.pulse_notes(
 id uuid primary key default gen_random_uuid(),owner uuid not null default auth.uid() references auth.users on delete cascade,
 title text not null check(length(trim(title)) between 1 and 120),body text not null check(length(trim(body)) between 1 and 30000),
 changed timestamptz not null default clock_timestamp());
create table if not exists public.pulse_rooms(
 id uuid primary key default gen_random_uuid(),owner uuid not null default auth.uid() references auth.users on delete cascade,
 drive uuid references public.placement_drives on delete cascade,circle uuid references public.study_circles on delete cascade,
 body text not null check(length(trim(body)) between 1 and 1600),meeting text check(meeting ~ '^https://(meet\.google\.com|meet\.jit\.si|([a-z0-9-]+\.)?zoom\.us|teams\.microsoft\.com)/[^[:space:]]+$' and length(meeting)<=1200),
 created timestamptz not null default now(),check(num_nonnulls(drive,circle)=1));
create table if not exists public.pulse_mentors(
 owner uuid primary key default auth.uid() references auth.users on delete cascade,nickname text not null check(length(trim(nickname)) between 2 and 40),
 skills text not null check(length(trim(skills)) between 2 and 200));
create table if not exists public.pulse_pairs(
 id uuid primary key default gen_random_uuid(),student uuid default auth.uid() references auth.users on delete cascade not null,
 mentor uuid references public.pulse_mentors on delete cascade not null,request text not null check(length(trim(request)) between 1 and 600),
 reply text check(length(reply)<=600),status text not null default 'Pending' check(status in ('Pending','Accepted','Declined','Completed')),
 check(student<>mentor),unique(student,mentor));
create table if not exists public.pulse_leagues(
 id uuid primary key default gen_random_uuid(),title text not null check(length(trim(title)) between 1 and 100),
 problems uuid[] not null check(cardinality(problems) between 1 and 20),starts timestamptz not null,ends timestamptz not null check(ends>starts));
create table if not exists public.pulse_players(
 league uuid references public.pulse_leagues on delete cascade,owner uuid default auth.uid() references auth.users on delete cascade,
 alias text not null check(length(trim(alias)) between 2 and 30),joined timestamptz not null default now(),primary key(league,owner),unique(league,alias));
create table if not exists public.pulse_passes(
 application uuid primary key references public.campus_applications on delete cascade,token uuid unique not null default gen_random_uuid(),expires timestamptz not null default now()+interval '5 minutes');
create table if not exists public.pulse_queue(
 application uuid primary key references public.campus_applications on delete cascade,
 arrived timestamptz not null default clock_timestamp(),stage text not null default 'Waiting' check(stage in ('Waiting','Called','Interviewing','Done','Absent')),changed timestamptz not null default now());
create table if not exists public.pulse_subscriptions(owner uuid primary key default auth.uid() references auth.users on delete cascade);
create table if not exists public.pulse_digests(
 student uuid references auth.users on delete cascade,week date,broadcast uuid unique references public.student_broadcasts on delete cascade,primary key(student,week));
create table if not exists public.pulse_snapshots(
 week date primary key,created timestamptz default now(),db_bytes bigint,failed bigint,attendance jsonb);
do $policies$
declare t text;
begin
 foreach t in array array['pulse_notes','pulse_rooms','pulse_mentors','pulse_pairs','pulse_leagues','pulse_players','pulse_passes','pulse_queue','pulse_subscriptions','pulse_digests','pulse_snapshots'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('drop policy if exists pulse_access on public.%I',t);
  execute format('drop policy if exists pulse_read on public.%I',t);
 end loop;
end;$policies$;
create or replace function public.pulse_note_version() returns trigger language plpgsql set search_path=pg_catalog as $f$
begin new.changed:=greatest(old.changed+interval '1 microsecond',clock_timestamp());return new;end;$f$;
revoke all on function public.pulse_note_version() from public,anon,authenticated;
drop trigger if exists pulse_version on public.pulse_notes;
create trigger pulse_version before update on public.pulse_notes for each row execute function public.pulse_note_version();
grant select,insert(title,body),update(title,body),delete on public.pulse_notes to authenticated;
create policy pulse_access on public.pulse_notes to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.fde_session_ready());
grant select,insert(drive,circle,body,meeting),delete on public.pulse_rooms to authenticated;
create or replace function public.pulse_member(job uuid,grp uuid) returns boolean language sql stable security definer set search_path=pg_catalog as $f$
 select public.fde_session_ready() and (exists(select from public.circle_members where circle_id=grp and user_id=auth.uid()) or
 exists(select from public.placement_drives where id=job and published));
$f$;
create policy pulse_read on public.pulse_rooms for select to authenticated using(public.pulse_member(drive,circle) or public.is_fde_admin());
drop policy if exists pulse_remove on public.pulse_rooms;
create policy pulse_remove on public.pulse_rooms for delete to authenticated using(public.fde_session_ready() and (owner=auth.uid() or public.is_fde_admin()));
create policy pulse_access on public.pulse_rooms for insert to authenticated with check(owner=auth.uid() and public.pulse_member(drive,circle));
grant select,insert(owner,nickname,skills),update(owner,nickname,skills),delete on public.pulse_mentors to authenticated;
create policy pulse_access on public.pulse_mentors to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.fde_session_ready());
create policy pulse_read on public.pulse_mentors for select to authenticated using(public.fde_session_ready());
grant select,insert(mentor,request),update(reply,status),delete on public.pulse_pairs to authenticated;
create policy pulse_read on public.pulse_pairs for select to authenticated using(public.fde_session_ready() and auth.uid() in (mentor,student));
create policy pulse_access on public.pulse_pairs to authenticated using(mentor=auth.uid() and public.fde_session_ready()) with check(auth.uid() in (mentor,student) and public.fde_session_ready());
drop policy if exists pulse_cancel on public.pulse_pairs;
create policy pulse_cancel on public.pulse_pairs for delete to authenticated using(student=auth.uid() and public.fde_session_ready());
grant select,insert(title,problems,starts,ends) on public.pulse_leagues to authenticated;
create policy pulse_read on public.pulse_leagues for select to authenticated using(public.fde_session_ready());
create policy pulse_access on public.pulse_leagues for insert to authenticated with check(public.is_fde_admin());
grant select,insert(league,alias) on public.pulse_players to authenticated;
create policy pulse_read on public.pulse_players for select to authenticated using(owner=auth.uid() and public.fde_session_ready());
create policy pulse_access on public.pulse_players for insert to authenticated with check(owner=auth.uid() and public.fde_session_ready() and exists(select from public.pulse_leagues where id=league and ends>now()));
grant select,insert,delete on public.pulse_subscriptions to authenticated;
create policy pulse_access on public.pulse_subscriptions to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.fde_session_ready());
grant select on public.pulse_snapshots to authenticated;
create policy pulse_read on public.pulse_snapshots for select to authenticated using(public.is_fde_admin());
create or replace function public.pulse_board(tournament uuid)
returns table(player text,solved bigint,attempts bigint,latest timestamptz)
language sql stable security definer set search_path=pg_catalog as $f$
 select p.alias,count(distinct r.problem) filter(where r.verdict='Passed'),count(r.id),max(r.created)
 from public.pulse_players p join public.pulse_leagues l on l.id=p.league
 left join public.pro_runs r on r.owner=p.owner and r.problem=any(l.problems) and r.created>=greatest(l.starts,p.joined) and r.created<l.ends
 where l.id=tournament and public.fde_session_ready() group by p.owner,p.alias order by 2 desc,3,4,1;
$f$;
create or replace function public.pulse_pass(app uuid) returns uuid language plpgsql security definer set search_path=pg_catalog as $f$
declare code uuid;
begin
 if public.fde_session_ready() is not true or not exists(select from public.campus_applications a join public.campus_students s on s.student=a.student
 where a.id=app and a.student=auth.uid() and s.status='Approved' and a.result in ('Registered','Shortlisted')) then raise exception 'Approved application required';end if;
 insert into public.pulse_passes(application) values(app) on conflict(application) do update set token=gen_random_uuid(),expires=now()+interval '5 minutes' returning token into code;
 return code;
end;$f$;
create or replace function public.pulse_checkin(code uuid,job uuid) returns text language plpgsql security definer set search_path=pg_catalog as $f$
declare app uuid;label text;
begin
 if public.fde_session_ready() is not true or public.hiring_staff(job) is not true then raise exception 'Drive staff required';end if;
 select a.id,s.full_name into app,label from public.pulse_passes p join public.campus_applications a on a.id=p.application join public.campus_students s on s.student=a.student
 where p.token=code and p.expires>now() and a.drive=job and a.result in ('Registered','Shortlisted') and s.status='Approved' for update of p;
 if app is null then raise exception 'Invalid, used or expired pass for this drive';end if;
 delete from public.pulse_passes where application=app;
 insert into public.pulse_queue(application) values(app) on conflict do nothing;
 if not found then return 'Already checked in';end if;
 return label||' checked in';
end;$f$;
create or replace function public.pulse_line(job uuid)
returns table(app uuid,candidate text,roll text,stage text,arrived timestamptz,place bigint)
language sql stable security definer set search_path=pg_catalog as $f$
 with q as (select a.id,a.student,s.full_name,s.roll_no,p.stage,p.arrived,
 case when p.stage='Waiting' then row_number() over(partition by p.stage order by p.arrived,p.application) end as pos
 from public.campus_applications a join public.campus_students s on s.student=a.student left join public.pulse_queue p on p.application=a.id where a.drive=job)
 select q.id,q.full_name,q.roll_no,coalesce(q.stage,'Not checked in'),q.arrived,q.pos from q where public.fde_session_ready() and (q.student=auth.uid() or public.hiring_staff(job)) order by q.arrived nulls last,q.full_name;
$f$;
create or replace function public.pulse_advance(app uuid,expected text,next_stage text) returns void language plpgsql security definer set search_path=pg_catalog as $f$
declare who uuid;
begin
 if public.fde_session_ready() is not true or public.hiring_app(app,true) is not true then raise exception 'Drive staff required';end if;
 update public.pulse_queue set stage=next_stage,changed=now() where application=app and stage=expected and stage<>next_stage;
 if not found then raise exception 'Refresh and choose a different status';end if;
 select student into who from public.campus_applications where id=app;
 insert into public.student_broadcasts(recipient,title,message) values(who,'Interview queue',next_stage||' · Check your waiting room for details.');
end;$f$;
drop trigger if exists pulse_queue_log on public.pulse_queue;
create trigger pulse_queue_log after insert or update on public.pulse_queue for each row execute function public.log_placement_moderation();
drop trigger if exists pulse_league_log on public.pulse_leagues;
create trigger pulse_league_log after insert on public.pulse_leagues for each row execute function public.log_placement_moderation();
create or replace function public.pulse_weekly() returns void language plpgsql security definer set search_path=pg_catalog as $f$
declare w date:=date_trunc('week',now() at time zone 'Asia/Kolkata')::date-7; rec record;msg uuid;
begin
 perform pg_advisory_xact_lock(7265119);
 perform public.pro_weekly_job();
 insert into public.pulse_snapshots(week,db_bytes,failed,attendance)
 with days as (select w+i as d from generate_series(0,4)i),
 logins as (select distinct user_id,(occurred_at at time zone 'Asia/Kolkata')::date as d from public.admin_auth_activity
 where event_type='login' and occurred_at>=w::timestamp at time zone 'Asia/Kolkata' and occurred_at<(w+5)::timestamp at time zone 'Asia/Kolkata'),
 att as (select s.student,s.full_name,s.roll_no,c.department,count(l.user_id) as present,
 count(*) filter(where l.user_id is null and exists(select from public.edu_records r where r.student=s.student and r.kind='Leave' and r.status='Approved' and r.day=days.d)) as excused,
 p.passed,p.exam_avg from public.campus_students s join public.campus_cohorts c on s.cohort=c.id cross join days
 left join logins l on l.user_id=s.student and l.d=days.d left join public.pro_weeks p on p.student=s.student and p.week=w
 where s.status='Approved' group by s.student,s.full_name,s.roll_no,c.department,p.passed,p.exam_avg)
 select w,pg_database_size(current_database()),(select count(*) from public.delivery_queue where state='failed' and created>=now()-interval '7 days'),
 coalesce(jsonb_agg(to_jsonb(att) order by department,full_name),'[]'::jsonb) from att on conflict(week) do nothing;
 for rec in select p.student from public.pro_weeks p join public.pulse_subscriptions s on s.owner=p.student
 join public.delivery_preferences e on e.owner=p.student and e.email_enabled where p.week=w
 and not exists(select from public.app_user_controls c where c.user_id=p.student and not c.is_enabled)
 and not exists(select from public.pulse_digests d where d.student=p.student and d.week=w)
 loop
 insert into public.student_broadcasts(recipient,title,message) values(rec.student,'Weekly performance','Open Weekly Reports to see your latest results.') returning id into msg;
 insert into public.pulse_digests values(rec.student,w,msg);
 end loop;
end;$f$;
create or replace function public.pulse_digest(ticket uuid) returns text language sql stable security definer set search_path=pg_catalog as $f$
 select format('Week beginning %s • Activity events %s • Code submissions %s • Passed %s • Exam average %s',p.week,p.activity,p.submissions,p.passed,coalesce(p.exam_avg::text||'%','No exams'))
 from public.delivery_queue q join public.pulse_digests d on d.broadcast=q.broadcast and d.student=q.recipient
 join public.pro_weeks p on p.student=d.student and p.week=d.week join public.pulse_subscriptions s on s.owner=p.student
 where q.id=ticket and q.device is null and q.state='sending';
$f$;
revoke all on function public.pulse_weekly(),public.pulse_digest(uuid) from public,anon,authenticated;
grant execute on function public.pulse_digest(uuid) to service_role;
revoke all on function public.pulse_member(uuid,uuid),public.pulse_board(uuid),public.pulse_pass(uuid),public.pulse_checkin(uuid,uuid),public.pulse_line(uuid),public.pulse_advance(uuid,text,text) from public,anon;
grant execute on function public.pulse_member(uuid,uuid),public.pulse_board(uuid),public.pulse_pass(uuid),public.pulse_checkin(uuid,uuid),public.pulse_line(uuid),public.pulse_advance(uuid,text,text) to authenticated;
do $job$ begin
 if exists(select from pg_extension where extname='pg_cron') then perform cron.schedule('fde-weekly-pulse','0 2 * * 1','select public.pulse_weekly()');end if;
end;$job$;
notify pgrst,'reload schema';
commit;

-- Apply after career-release.sql and interview-experiences.sql
begin;
create table if not exists public.plus_records(
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('Marksheet','Skill','Milestone','Question')),
 title text not null check(length(trim(title)) between 1 and 500),
 note text not null default '' check(length(note)<=5000), score int check(score between 0 and 100),
 done boolean not null default false, created timestamptz not null default now()
);
create table if not exists public.plus_companies(
 id uuid primary key default gen_random_uuid(), owner uuid not null default auth.uid() references auth.users on delete cascade,
 name text not null check(length(trim(name)) between 1 and 100), website text not null check(website ~ '^https://[^[:space:]]+$'),
 evidence text not null check(length(trim(evidence)) between 1 and 1500),
 status text not null default 'Pending' check(status in ('Pending','Verified','Rejected')), unique(owner,name)
);
create table if not exists public.plus_jobs(
 drive uuid primary key references public.placement_drives on delete cascade, company_id uuid not null references public.plus_companies
);
create table if not exists public.plus_scores(
 id uuid primary key default gen_random_uuid(), application uuid not null references public.campus_applications on delete cascade,
 reviewer uuid default auth.uid() not null references auth.users on delete cascade, round_name text not null check(length(trim(round_name)) between 1 and 100),
 technical int not null check(technical between 1 and 5), communication int not null check(communication between 1 and 5),
 problem_solving int not null check(problem_solving between 1 and 5), feedback text not null check(length(trim(feedback)) between 1 and 2000),
 unique(application,reviewer,round_name)
);
create table if not exists public.plus_joining(
 application uuid primary key references public.campus_applications on delete cascade, joining date not null,
 instructions text not null check(length(instructions)<=3000), stage text not null default 'Scheduled' check(stage in ('Scheduled','Documents ready','Joined','Deferred'))
);
create table if not exists public.plus_tickets(
 id uuid primary key default gen_random_uuid(),owner uuid not null default auth.uid() references auth.users on delete cascade,
 subject text not null check(length(trim(subject)) between 1 and 150),body text not null check(length(trim(body)) between 1 and 3000),
 status text not null default 'Open' check(status in ('Open','In progress','Resolved')), reply text check(length(reply)<=3000),created timestamptz default now()
);
create table if not exists public.plus_news(
 id uuid primary key default gen_random_uuid(),title text not null check(length(trim(title)) between 1 and 150),
 body text not null check(length(trim(body)) between 1 and 4000),created timestamptz default now()
);
create table if not exists public.plus_alumni(
 id uuid primary key default gen_random_uuid(), mentor uuid not null references auth.users on delete cascade,
 topic text not null check(length(trim(topic)) between 1 and 250), starts timestamptz not null, unique(mentor,starts)
);
create table if not exists public.plus_bookings(
 slot uuid primary key references public.plus_alumni on delete cascade,student uuid not null default auth.uid() references auth.users on delete cascade,
 meeting text not null default '' check(length(meeting)<=500)
);
create table if not exists public.plus_votes(
 experience uuid references public.interview_experiences on delete cascade, owner uuid default auth.uid() references auth.users on delete cascade,
 primary key(experience,owner)
);
create table if not exists public.plus_comments(
 id uuid primary key default gen_random_uuid(),experience uuid not null references public.interview_experiences on delete cascade,
 owner uuid not null default auth.uid() references auth.users on delete cascade,body text not null check(length(trim(body)) between 1 and 1200),created timestamptz default now()
);
create table if not exists public.plus_config(
 id boolean primary key default true check(id),hidden text[] not null default '{}',idle_minutes int not null default 60 check(idle_minutes between 5 and 480)
);
insert into public.plus_config(id) values(true) on conflict do nothing;
create table if not exists public.plus_devices(
 owner uuid references auth.users on delete cascade, device uuid, label text not null,seen timestamptz not null default now(), primary key(owner,device)
);
create table if not exists public.plus_reminders(
 student uuid references auth.users on delete cascade, sent date default current_date, primary key(student,sent)
);
do $init$
declare t text;
begin
 foreach t in array array['plus_records','plus_companies','plus_jobs','plus_scores','plus_joining','plus_tickets','plus_news','plus_alumni','plus_bookings','plus_votes','plus_comments','plus_config','plus_devices','plus_reminders'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('drop policy if exists plus_admin on public.%I',t);
 if t not in ('plus_records','plus_devices') then
 execute format('create policy plus_admin on public.%I to authenticated using(public.is_fde_admin()) with check(public.is_fde_admin())',t);
 end if;
 execute format('drop policy if exists plus_read on public.%I',t);
 execute format('drop policy if exists plus_write on public.%I',t);
 execute format('drop policy if exists plus_remove on public.%I',t);
 execute format('drop trigger if exists plus_log on public.%I',t);
 if t not in ('plus_records','plus_devices','plus_votes') then
 execute format('create trigger plus_log after insert or update or delete on public.%I for each row execute function public.log_placement_moderation()',t);
 end if;
 end loop;
end;$init$;
grant insert,update,delete on public.plus_records to authenticated;
create policy plus_write on public.plus_records to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.fde_session_ready());
grant insert(name,website,evidence),update(status) on public.plus_companies to authenticated;
create policy plus_read on public.plus_companies for select to authenticated using(public.fde_session_ready() and owner=auth.uid());
create policy plus_write on public.plus_companies for insert to authenticated with check(public.fde_session_ready() and owner=auth.uid() and status='Pending');
create policy plus_read on public.plus_jobs for select to authenticated using(public.hiring_staff(drive));
grant insert(application,round_name,technical,communication,problem_solving,feedback) on public.plus_scores to authenticated;
create policy plus_read on public.plus_scores for select to authenticated using(public.hiring_app(application,true));
create policy plus_write on public.plus_scores for insert to authenticated with check(reviewer=auth.uid() and public.hiring_app(application,true));
grant insert,update on public.plus_joining to authenticated;
create policy plus_read on public.plus_joining for select to authenticated using(public.hiring_app(application));
create policy plus_write on public.plus_joining to authenticated using(public.hiring_app(application,true)) with check(public.hiring_app(application,true));
grant insert(subject,body),update(status,reply) on public.plus_tickets to authenticated;
create policy plus_read on public.plus_tickets for select to authenticated using(owner=auth.uid() and public.fde_session_ready());
create policy plus_write on public.plus_tickets for insert to authenticated with check(owner=auth.uid() and public.fde_session_ready());
grant insert(title,body),delete on public.plus_news to authenticated;
grant insert(mentor,topic,starts),delete on public.plus_alumni to authenticated;
grant update(hidden,idle_minutes) on public.plus_config to authenticated;
create policy plus_read on public.plus_news for select to authenticated using(public.fde_session_ready());
create policy plus_read on public.plus_config for select to authenticated using(public.fde_session_ready());
create policy plus_read on public.plus_alumni for select to authenticated using(public.fde_session_ready());
create policy plus_read on public.plus_bookings for select to authenticated using(public.fde_session_ready() and (student=auth.uid() or exists(select from public.plus_alumni s where s.id=slot and s.mentor=auth.uid())));
grant update(meeting) on public.plus_bookings to authenticated;
create policy plus_write on public.plus_bookings for update to authenticated using(public.fde_session_ready() and exists(select from public.plus_alumni s where s.id=slot and s.mentor=auth.uid()));
grant insert(experience),delete on public.plus_votes to authenticated;
grant insert(experience,body),delete on public.plus_comments to authenticated;
create policy plus_read on public.plus_votes for select to authenticated using(public.fde_session_ready() and owner=auth.uid());
create policy plus_write on public.plus_votes for insert to authenticated with check(public.fde_session_ready() and owner=auth.uid() and exists(select from public.interview_experiences e where e.id=experience and e.published));
create policy plus_remove on public.plus_votes for delete to authenticated using(owner=auth.uid() and public.fde_session_ready());
create policy plus_read on public.plus_comments for select to authenticated using(public.fde_session_ready() and exists(select from public.interview_experiences e where e.id=experience and e.published));
create policy plus_write on public.plus_comments for insert to authenticated with check(public.fde_session_ready() and owner=auth.uid() and exists(select from public.interview_experiences e where e.id=experience and e.published));
create policy plus_remove on public.plus_comments for delete to authenticated using(owner=auth.uid() and public.fde_session_ready());
create policy plus_read on public.plus_devices for select to authenticated using(owner=auth.uid() and public.fde_session_ready());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('fde-marks','fde-marks',false,5242880,array['application/pdf']) on conflict(id) do nothing;
do $bucket$ begin
 if exists(select from storage.buckets where id='fde-marks' and public) then raise exception 'Private bucket required';end if;
end;$bucket$;
drop policy if exists marks_private on storage.objects;
create policy marks_private on storage.objects to authenticated using(bucket_id='fde-marks' and public.fde_session_ready() and (storage.foldername(name))[1]=auth.uid()::text)
 with check(bucket_id='fde-marks' and public.fde_session_ready() and (storage.foldername(name))[1]=auth.uid()::text and name like '%.pdf');

create or replace function public.plus_post(org uuid,job text,criteria text,closing date,link text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $fn$
declare d uuid; company_name text;
begin
 select c.name into strict company_name from public.plus_companies c where c.id=org and c.owner=auth.uid() and c.status='Verified' and public.fde_session_ready() for share;
 if closing<current_date then raise exception 'Deadline has passed';end if;
 insert into public.placement_drives(company,role,eligibility,deadline,application_url) values(company_name,job,criteria,closing,link) returning id into d;
 insert into public.plus_jobs(drive,company_id) values(d,org);
 insert into public.hiring_access(member,drive) values(auth.uid(),d);
 return d;
end;$fn$;
create or replace function public.plus_visibility(job_id uuid,visible boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 update public.placement_drives d set published=visible from public.plus_jobs j join public.plus_companies c on c.id=j.company_id
 where d.id=j.drive and j.drive=job_id and c.status='Verified' and c.owner=auth.uid() and public.hiring_staff(d.id);
 if not found then raise exception 'No matching job';end if;
end;$fn$;
create or replace function public.plus_roster()
returns table(application uuid,drive uuid,company text,role_name text,candidate text,roll text,stage text,pay numeric,reply text,deadline date)
language sql stable security definer set search_path=pg_catalog as $fn$
 select a.id,d.id,d.company,d.role,s.full_name,s.roll_no,a.result,a.offer_inr,a.response,d.deadline from public.campus_applications a join public.campus_students s on s.student=a.student join public.placement_drives d on d.id=a.drive
 where public.hiring_staff(d.id) and s.status='Approved' order by d.company,s.full_name;
$fn$;
create or replace function public.plus_job_list()
returns table(id uuid,title text,visible boolean)
language sql stable security definer set search_path=pg_catalog as $fn$
 select d.id,d.company||' · '||d.role,d.published from public.plus_jobs j join public.placement_drives d on d.id=j.drive join public.plus_companies c on j.company_id=c.id
 where c.owner=auth.uid() and public.hiring_staff(d.id);
$fn$;
create or replace function public.plus_guard()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if tg_table_name='plus_joining' then
 if not exists(select from public.campus_applications a where a.id=new.application and a.result='Selected' and a.response='Accepted') then raise exception 'An accepted offer is required';end if;
 elsif tg_table_name='plus_companies' then
 if new.status<>'Verified' and old.status='Verified' then
 update public.placement_drives set published=false where id in (select drive from public.plus_jobs where company_id=new.id);
 delete from public.hiring_access where member=new.owner and drive in (select drive from public.plus_jobs where company_id=new.id);
 elsif new.status='Verified' and old.status<>'Verified' then
 insert into public.hiring_access(member,drive) select new.owner,j.drive from public.plus_jobs j where j.company_id=new.id on conflict do nothing;
 end if;
 end if;
 return new;
end;$fn$;
drop trigger if exists plus_guard on public.plus_joining;
create trigger plus_guard before insert or update on public.plus_joining for each row execute function public.plus_guard();
drop trigger if exists plus_guard on public.plus_companies;
create trigger plus_guard after update of status on public.plus_companies for each row execute function public.plus_guard();

create or replace function public.plus_slots()
returns table(id uuid,topic text,starts timestamptz,taken boolean,mine boolean,hosting boolean)
language sql stable security definer set search_path=pg_catalog as $fn$
 select a.id,a.topic,a.starts,b.slot is not null,coalesce(b.student=auth.uid(),false),a.mentor=auth.uid()
 from public.plus_alumni a left join public.plus_bookings b on b.slot=a.id where public.fde_session_ready() and a.starts>now() order by a.starts;
$fn$;
create or replace function public.plus_reserve(wanted uuid,reserve boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
declare moment timestamptz;
begin
 perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
 select starts into strict moment from public.plus_alumni where id=wanted and mentor<>auth.uid() and starts>now() and public.fde_session_ready() for update;
 if reserve then
 if exists(select from public.plus_bookings b join public.plus_alumni s on s.id=b.slot where b.student=auth.uid() and s.starts=moment) then raise exception 'You have a booking at that time';end if;
 insert into public.plus_bookings(slot,student) values(wanted,auth.uid());
 else delete from public.plus_bookings where slot=wanted and student=auth.uid();end if;
end;$fn$;
create or replace function public.plus_counts()
returns table(experience uuid,votes bigint)
language sql stable security definer set search_path=pg_catalog as $fn$
 select v.experience,count(*) from public.plus_votes v join public.interview_experiences e on e.id=v.experience where e.published and public.fde_session_ready() group by v.experience;
$fn$;
create or replace function public.plus_device(browser_id uuid,description text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if public.fde_session_ready() is not true then raise exception 'Sign in required';end if;
 update public.plus_devices set seen=now() where owner=auth.uid() and device=browser_id;
 if found then return false;end if;
 if (select count(*) from public.plus_devices where owner=auth.uid() and seen>now()-interval '1 day')>=20 then return false;end if;
 insert into public.plus_devices(owner,device,label) values(auth.uid(),browser_id,left(description,150)) on conflict do nothing;
 if not found then return false;end if;
 insert into public.student_broadcasts(recipient,title,message) values(auth.uid(),'New browser sign-in',left(description,150)||' · If unfamiliar, sign out other sessions and change your password.');
 return true;
end;$fn$;
create or replace function public.plus_sessions()
returns table(started timestamptz,last_seen timestamptz,browser text,current_device boolean)
language sql stable security definer set search_path=pg_catalog as $fn$
 select s.created_at,s.updated_at,coalesce(s.user_agent::text,'Unknown'),s.id::text=auth.jwt()->>'session_id' from auth.sessions s
 where s.user_id=auth.uid() and public.fde_session_ready() and (s.not_after is null or s.not_after>now()) order by s.updated_at desc;
$fn$;
create or replace function public.plus_inactive(send_now boolean)
returns integer language plpgsql security definer set search_path=pg_catalog as $fn$
declare ids uuid[];n integer;
begin
 if public.is_fde_admin() is not true then raise exception 'Admin access required';end if;
 select array_agg(s.student) into ids from public.campus_students s join auth.users u on u.id=s.student
 where s.status='Approved' and coalesce(u.last_sign_in_at,u.created_at)<now()-interval '14 days'
 and not exists(select from public.app_user_controls c where c.user_id=s.student and (not c.is_enabled or c.app_role='admin'))
 and not exists(select from public.user_activity_events e where e.user_id=s.student and e.occurred_at>now()-interval '14 days')
 and not exists(select from public.plus_reminders r where r.student=s.student and r.sent>current_date-7);
 if not send_now then return coalesce(cardinality(ids),0);end if;
 with targets as (insert into public.plus_reminders(student) select unnest(ids) on conflict do nothing returning student)
 insert into public.student_broadcasts(recipient,title,message) select student,'Resume placement practice','Check your upcoming drives and start one daily practice task.' from targets;
 get diagnostics n=row_count;return n;
end;$fn$;
revoke all on function public.plus_guard() from public,anon,authenticated;
do $permissions$
declare f regprocedure;
begin
 foreach f in array array['public.plus_post(uuid,text,text,date,text)'::regprocedure,'public.plus_visibility(uuid,boolean)'::regprocedure,'public.plus_roster()'::regprocedure,'public.plus_job_list()'::regprocedure,'public.plus_slots()'::regprocedure,'public.plus_reserve(uuid,boolean)'::regprocedure,'public.plus_counts()'::regprocedure,'public.plus_device(uuid,text)'::regprocedure,'public.plus_sessions()'::regprocedure,'public.plus_inactive(boolean)'::regprocedure] loop
 execute format('revoke all on function %s from public,anon',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end;$permissions$;

create or replace function public.plus_report(report_year int)
returns table(segment text,category text,applications bigint,selections bigint,accepted bigint,placed bigint,average_pay numeric,highest_pay numeric)
language sql stable security definer set search_path=pg_catalog as $fn$
 with data as (
 select a.student,c.department,d.company,a.result,a.response,a.offer_inr from public.campus_applications a
 join public.campus_students s on s.student=a.student join public.campus_cohorts c on c.id=s.cohort
 join public.placement_drives d on d.id=a.drive where public.is_fde_admin() and extract(year from d.deadline)=report_year
 ), parts as (
 select 'Department' as seg,department as cat,* from data union all
 select 'Recruiter',company,* from data union all select 'Overall','All',* from data
 )
 select seg,cat,count(*),count(*) filter(where result='Selected'),count(*) filter(where response='Accepted'),
 count(distinct student) filter(where response='Accepted'),round(avg(offer_inr) filter(where response='Accepted'),2),max(offer_inr) filter(where response='Accepted')
 from parts group by seg,cat order by seg,cat;
$fn$;
revoke all on function public.plus_report(int) from public,anon;
grant execute on function public.plus_report(int) to authenticated;
create or replace function public.plus_heatmap()
returns table(day_key date,actions bigint) language sql stable security definer set search_path=pg_catalog as $fn$
 select (occurred_at at time zone 'Asia/Kolkata')::date,count(*) from public.user_activity_events
 where user_id=auth.uid() and public.fde_session_ready() and occurred_at>=now()-interval '92 days' group by 1;
$fn$;
revoke all on function public.plus_heatmap() from public,anon;
grant execute on function public.plus_heatmap() to authenticated;
create table if not exists public.plus_refresh(id boolean primary key default true check(id), changed timestamptz not null default now());
alter table public.plus_refresh enable row level security;
revoke all on public.plus_refresh from public,anon,authenticated;
grant select on public.plus_refresh to authenticated;
drop policy if exists plus_read on public.plus_refresh;
create policy plus_read on public.plus_refresh for select to authenticated using(public.is_fde_admin());
insert into public.plus_refresh(id) values(true) on conflict do nothing;
create or replace function public.plus_notify()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 update public.plus_refresh set changed=clock_timestamp() where id;
 return null;
end;$fn$;
revoke all on function public.plus_notify() from public,anon,authenticated;
drop trigger if exists plus_notify on public.campus_applications;
create trigger plus_notify after insert or update or delete on public.campus_applications for each statement execute function public.plus_notify();
do $publication$
begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables)
 and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='plus_refresh') then
 alter publication supabase_realtime add table public.plus_refresh;
 end if;
end;$publication$;
notify pgrst,'reload schema';
commit;

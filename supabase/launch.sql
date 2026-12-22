-- After placement-suite.sql, setup.sql, drive-eligibility.sql and career-release.sql
begin;
create table if not exists public.launch_settings(
 id boolean primary key default true check(id),brand text not null default 'FDE Mission 2027' check(length(trim(brand)) between 1 and 72),
 logo text not null default '' check(logo='' or logo ~ '^https://[^[:space:]]+$'),
 popup text not null default '' check(length(popup)<=1500),until_at timestamptz,policy text not null default '' check(length(policy)<=8000),
 need_mfa boolean not null default false,revision timestamptz not null default now()
);
insert into public.launch_settings(id) values(true) on conflict do nothing;
create or replace function public.launch_need_mfa()
returns boolean language sql stable security definer set search_path=pg_catalog as $fn$
 select coalesce((select need_mfa from public.launch_settings where id),false);
$fn$;
create or replace function public.fde_session_ready()
returns boolean language sql stable security definer set search_path=pg_catalog as $fn$
 select auth.uid() is not null and (coalesce(auth.jwt()->>'aal','')='aal2' or
 (not public.launch_need_mfa() and not exists(select from auth.mfa_factors f where f.user_id=auth.uid() and f.status='verified' and f.factor_type='totp')))
 and not exists(select from public.app_user_controls c where c.user_id=auth.uid() and not c.is_enabled);
$fn$;
create table if not exists public.launch_academics(
 student uuid primary key default auth.uid() references auth.users on delete cascade,branch text not null check(length(trim(branch)) between 1 and 64),
 graduation int not null check(graduation between 2000 and 2100),cgpa numeric(4,2) not null check(cgpa between 0 and 10),backlogs int not null check(backlogs between 0 and 100)
);
create table if not exists public.launch_reviews(
 material uuid references public.study_materials on delete cascade,author uuid default auth.uid() references auth.users on delete cascade,
 stars int not null check(stars between 1 and 5),body text not null check(length(trim(body)) between 1 and 1200),primary key(material,author)
);
create table if not exists public.launch_requests(
 id uuid primary key default gen_random_uuid(),author uuid not null default auth.uid() references auth.users on delete cascade,
 body text not null check(length(trim(body)) between 1 and 1000),stage text not null default 'Proposed' check(stage in ('Proposed','Planned','Released','Closed')),created timestamptz default now()
);
create table if not exists public.launch_votes(
 request uuid references public.launch_requests on delete cascade,author uuid default auth.uid() references auth.users on delete cascade,primary key(request,author)
);
create table if not exists public.launch_endorsements(
 skill uuid references public.plus_records on delete cascade,endorser uuid default auth.uid() references auth.users on delete cascade,primary key(skill,endorser)
);
create table if not exists public.launch_awards(
 id uuid primary key default gen_random_uuid(),student uuid not null references public.campus_students on delete cascade,
 course text not null check(length(trim(course)) between 1 and 180),issued date not null default current_date,
 revoked boolean not null default false,unique(student,course)
);
create table if not exists public.launch_decisions(
 application uuid primary key references public.campus_applications on delete cascade,position_no int check(position_no>0),deadline timestamptz,feedback text check(length(feedback)<=2500)
);
create table if not exists public.launch_alerts(application uuid references public.campus_applications on delete cascade,deadline timestamptz,primary key(application,deadline));
create table if not exists public.launch_logins(
 owner uuid references auth.users on delete cascade,sid text not null,device text not null,seen timestamptz not null default now(),risk boolean not null,primary key(owner,sid)
);
create table if not exists public.launch_aliases(
 owner uuid primary key default auth.uid() references auth.users on delete cascade,nickname text unique not null check(length(trim(nickname)) between 2 and 36)
);
do $setup$
declare t text;
begin
 foreach t in array array['launch_settings','launch_academics','launch_reviews','launch_requests','launch_votes','launch_endorsements','launch_awards','launch_decisions','launch_alerts','launch_logins','launch_aliases'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('drop policy if exists launch_manage on public.%I',t);
 execute format('drop policy if exists launch_view on public.%I',t);
 execute format('drop policy if exists launch_admin on public.%I',t);
 if t in ('launch_settings','launch_awards','launch_requests','launch_reviews','launch_decisions','launch_logins','launch_academics') then
 execute format('create policy launch_admin on public.%I to authenticated using(public.is_fde_admin()) with check(public.is_fde_admin())',t);
 end if;
 if t in ('launch_settings','launch_requests') then
 execute format('create policy launch_view on public.%I for select to authenticated using(public.fde_session_ready())',t);
 end if;
 if t in ('launch_settings','launch_awards','launch_decisions') then
 execute format('drop trigger if exists launch_audit on public.%I',t);
 execute format('create trigger launch_audit after insert or update or delete on public.%I for each row execute function public.log_placement_moderation()',t);
 end if;
 end loop;
end;$setup$;
grant update(brand,logo,popup,until_at,policy,need_mfa,revision) on public.launch_settings to authenticated;
grant insert,update on public.launch_academics,public.launch_aliases to authenticated;
grant delete on public.launch_aliases to authenticated;
create policy launch_manage on public.launch_academics to authenticated using(student=auth.uid() and public.fde_session_ready()) with check(student=auth.uid() and public.fde_session_ready());
create policy launch_manage on public.launch_aliases to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.fde_session_ready());
grant insert,update,delete on public.launch_reviews to authenticated;
create policy launch_view on public.launch_reviews for select to authenticated using(public.fde_session_ready() and exists(select 1 from public.study_materials where id=material));
create policy launch_manage on public.launch_reviews to authenticated using(author=auth.uid() and public.fde_session_ready()) with check(author=auth.uid() and public.fde_session_ready() and exists(select 1 from public.study_materials where id=material));
grant insert(body),update(stage),delete on public.launch_requests to authenticated;
create policy launch_manage on public.launch_requests for insert to authenticated with check(author=auth.uid() and public.fde_session_ready());
grant insert(request),delete on public.launch_votes to authenticated;
create policy launch_manage on public.launch_votes to authenticated using(author=auth.uid() and public.fde_session_ready()) with check(author=auth.uid() and public.fde_session_ready());
create policy launch_view on public.launch_endorsements for select to authenticated using(public.fde_session_ready() and (endorser=auth.uid() or exists(select from public.plus_records r where r.id=skill and r.owner=auth.uid())));
grant insert(student,course),update(revoked) on public.launch_awards to authenticated;
create policy launch_view on public.launch_awards for select to authenticated using(student=auth.uid() and public.fde_session_ready());
create policy launch_view on public.launch_decisions for select to authenticated using(public.hiring_app(application));
create policy launch_view on public.launch_logins for select to authenticated using(owner=auth.uid() and public.fde_session_ready());

create or replace function public.launch_session()
returns boolean language plpgsql security definer set search_path=pg_catalog as $fn$
declare session_key text:=auth.jwt()->>'session_id'; agent text; flagged boolean;
begin
 if public.fde_session_ready() is not true or session_key is null then return false;end if;
 select coalesce(s.user_agent,'Unknown') into agent from auth.sessions s where s.user_id=auth.uid() and s.id::text=session_key;
 if not found then return false;end if;
 select count(*)>=3 or coalesce(bool_or(device<>agent and seen>now()-interval '10 minutes'),false) into flagged from public.launch_logins where owner=auth.uid() and seen>now()-interval '15 minutes';
 insert into public.launch_logins(owner,sid,device,risk) values(auth.uid(),session_key,agent,flagged) on conflict do nothing;
 if not found then return false;end if;
 if flagged then insert into public.student_broadcasts(recipient,title,message) values(auth.uid(),'Check recent sign-ins','Several sessions or a different browser appeared in a short time. Review Session Manager and revoke unfamiliar sessions.');end if;
 return flagged;
end;$fn$;

create or replace function public.launch_settings_guard()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if new.need_mfa and not old.need_mfa and coalesce(auth.jwt()->>'aal','')<>'aal2' then raise exception 'Sign in with an authenticator before enabling enforcement';end if;
 new.revision=now();return new;
end;$fn$;
drop trigger if exists enforce_admin_mfa on public.launch_settings;
create trigger enforce_admin_mfa before update on public.launch_settings for each row execute function public.launch_settings_guard();
create or replace function public.launch_endorse(p_skill uuid)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if not exists(select from public.plus_records r where r.id=p_skill and r.kind='Skill' and r.owner<>auth.uid() and public.fde_session_ready()) then raise exception 'Use another member’s shared skill ID';end if;
 insert into public.launch_endorsements(skill) values(p_skill) on conflict do nothing;
end;$fn$;
create or replace function public.launch_votes_count()
returns table(item uuid,total bigint) language sql stable security definer set search_path=pg_catalog as $fn$
 select request,count(*) from public.launch_votes where public.fde_session_ready() group by request;
$fn$;
create or replace function public.launch_verify(code uuid)
returns table(recipient text,course text,issued date,revoked boolean) language sql stable security definer set search_path=pg_catalog as $fn$
 select s.full_name,a.course,a.issued,a.revoked from public.launch_awards a join public.campus_students s on s.student=a.student where a.id=code;
$fn$;
create or replace function public.launch_board(period text)
returns table(language text,alias_name text,solved bigint,attempts bigint) language sql stable security definer set search_path=pg_catalog as $fn$
 select r.lang,a.nickname,count(distinct r.problem) filter(where r.verdict='Passed'),count(*) from public.pro_runs r join public.launch_aliases a on a.owner=r.owner
 where public.fde_session_ready() and r.problem is not null and period in ('day','week','all')
 and (period='all' or r.created>=date_trunc(case when period='day' then 'day' else 'week' end,now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')
 group by r.lang,a.nickname order by 1,3 desc,4,2;
$fn$;

create or replace function public.launch_screen()
returns table(app uuid,job uuid,company text,role_name text,candidate text,status text,checks text,eligible boolean)
language sql stable security definer set search_path=pg_catalog as $fn$
 with applicants as (
 select a.id,d.id as drive,d.company,d.role,s.full_name,a.result,
 concat_ws(', ',case when p.student is null then 'Missing academics' end,
 case when p.cgpa<d.minimum_cgpa then 'CGPA' end,case when p.backlogs>d.max_backlogs then 'Backlogs' end,
 case when p.graduation<>d.graduation_year then 'Graduation year' end,
 case when nullif(trim(d.branches),'') is not null and lower(trim(d.branches)) not in ('all','any','all branches')
 and not exists(select from regexp_split_to_table(d.branches,'[,;|]') b where lower(trim(b))=lower(trim(p.branch))) then 'Branch' end) as issues
 from public.campus_applications a join public.campus_students s on s.student=a.student join public.placement_drives d on d.id=a.drive
 left join public.launch_academics p on p.student=a.student
 where s.status='Approved' and (public.hiring_staff(d.id) or (a.student=auth.uid() and public.fde_session_ready())))
 select *,issues='' from applicants;
$fn$;
create or replace function public.launch_rules(job uuid,branches_in text,year_in int,cgpa_in numeric,backlog_in int)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if public.hiring_staff(job) is not true then raise exception 'Assigned staff only';end if;
 update public.placement_drives set branches=branches_in,graduation_year=year_in,minimum_cgpa=cgpa_in,max_backlogs=backlog_in where id=job;
end;$fn$;
create or replace function public.launch_schedule(job uuid,ids uuid[],round_in text,venue text,start_time timestamptz,gap int)
returns int language plpgsql security definer set search_path=pg_catalog as $fn$
declare n int;
begin
 if public.hiring_staff(job) is not true or coalesce(cardinality(ids),0) not between 1 and 200 or gap is null or gap not between 5 and 240 or start_time<=now() then raise exception 'Check permissions, slots and time';end if;
 insert into public.hiring_rounds(application,label,location,starts)
 select a.app,round_in,venue,start_time+make_interval(mins=>gap*(x.i::int-1)) from unnest(ids) with ordinality x(id,i) join public.launch_screen() a on a.app=x.id where a.job=$1 and a.eligible and a.status in ('Registered','Shortlisted');
 get diagnostics n=row_count;
 if n<>cardinality(ids) then raise exception 'Applicants changed or ineligible. No appointments created.';end if;return n;
end;$fn$;
create or replace function public.launch_decide(app_id uuid,wait_no int,deadline_in timestamptz,notes text)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
declare a public.campus_applications;
begin
 select * into strict a from public.campus_applications where id=app_id and public.hiring_app(app_id,true) for update;
 if deadline_in is not null and (a.result<>'Selected' or a.response is not null or deadline_in<=now()) then raise exception 'Future deadlines require a pending selection';end if;
 if wait_no is not null and a.result not in ('Registered','Shortlisted') then raise exception 'Only pending candidates may be waitlisted';end if;
 if wait_no is not null then
 perform pg_advisory_xact_lock(hashtext(a.drive::text));
 if exists(select from public.launch_decisions l join public.campus_applications b on b.id=l.application where b.drive=a.drive and b.id<>app_id and b.result in ('Registered','Shortlisted') and l.position_no=wait_no) then raise exception 'Waitlist position already assigned';end if;
 end if;
 insert into public.launch_decisions(application,position_no,deadline,feedback) values(app_id,wait_no,deadline_in,notes)
 on conflict(application) do update set position_no=excluded.position_no,deadline=excluded.deadline,feedback=excluded.feedback;
 insert into public.student_broadcasts(recipient,title,message) values(a.student,'Recruitment update','Check Application Centre for recruiter feedback, waitlist status and deadlines.'||case when deadline_in is not null then ' Respond by '||to_char(deadline_in at time zone 'Asia/Kolkata','DD Mon YYYY HH24:MI')||' IST.' else '' end);
end;$fn$;
create or replace function public.launch_remind()
returns void language sql security definer set search_path=pg_catalog as $fn$
 with due as (insert into public.launch_alerts(application,deadline)
 select d.application,d.deadline from public.launch_decisions d join public.campus_applications a on a.id=d.application
 where a.result='Selected' and a.response is null and d.deadline>now() and d.deadline<=now()+interval '48 hours'
 on conflict do nothing returning *)
 insert into public.student_broadcasts(recipient,title,message)
 select a.student,'Offer response due',p.company||' · Respond in Campus Registration by '||to_char(d.deadline at time zone 'Asia/Kolkata','DD Mon YYYY HH24:MI')||' IST.' from due d join public.campus_applications a on a.id=d.application join public.placement_drives p on p.id=a.drive;
$fn$;
create or replace function public.launch_reply_guard()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if old.response is null and new.response is not null and exists(select from public.launch_decisions where application=new.id and deadline<=now()) then raise exception 'The offer deadline has passed. Contact your recruiter.';end if;
 if old.result<>new.result then update public.launch_decisions set position_no=null,deadline=null where application=new.id;end if;
 return new;
end;$fn$;
drop trigger if exists launch_reply on public.campus_applications;
create trigger launch_reply before update of response,result on public.campus_applications for each row execute function public.launch_reply_guard();
create or replace function public.launch_usage()
returns table(item text,bytes bigint) language sql stable security definer set search_path=pg_catalog as $fn$
 select relname::text,pg_total_relation_size(relid) from pg_stat_user_tables where schemaname='public' and public.is_fde_admin() order by 2 desc;
$fn$;
create or replace function public.launch_months(y int)
returns table(department text,batch text,month_no int,applications bigint,selections bigint,placed bigint,pay numeric)
language sql stable security definer set search_path=pg_catalog as $fn$
 select c.department,c.batch,extract(month from d.deadline)::int,count(*),count(*) filter(where a.result='Selected'),count(distinct a.student) filter(where a.response='Accepted'),round(avg(a.offer_inr) filter(where a.response='Accepted'),2)
 from public.campus_applications a join public.campus_students s on a.student=s.student join public.campus_cohorts c on c.id=s.cohort join public.placement_drives d on d.id=a.drive
 where public.is_fde_admin() and extract(year from d.deadline)=y group by 1,2,3 order by 1,2,3;
$fn$;
revoke all on function public.launch_remind(),public.launch_reply_guard(),public.launch_settings_guard() from public,anon,authenticated;
revoke all on function public.launch_verify(uuid) from public;
grant execute on function public.launch_verify(uuid) to anon,authenticated;
do $permissions$
declare sig regprocedure;
begin
 foreach sig in array array['public.launch_need_mfa()'::regprocedure,'public.launch_session()'::regprocedure,'public.launch_endorse(uuid)'::regprocedure,'public.launch_votes_count()'::regprocedure,'public.launch_board(text)'::regprocedure,'public.launch_screen()'::regprocedure,'public.launch_rules(uuid,text,int,numeric,int)'::regprocedure,'public.launch_schedule(uuid,uuid[],text,text,timestamptz,int)'::regprocedure,'public.launch_decide(uuid,int,timestamptz,text)'::regprocedure,'public.launch_usage()'::regprocedure,'public.launch_months(int)'::regprocedure] loop
 execute format('revoke all on function %s from public,anon',sig);
 execute format('grant execute on function %s to authenticated',sig);
 end loop;
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('fde-offer-deadlines','15 * * * *','select public.launch_remind()');
 end if;
end;$permissions$;
notify pgrst,'reload schema';
commit;

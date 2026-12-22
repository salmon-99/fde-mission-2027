-- Apply after campus.sql, study-collaboration.sql and career-hub.sql.
begin;
create table if not exists public.hiring_access(
 id uuid primary key default gen_random_uuid(), member uuid not null references auth.users on delete cascade,
 drive uuid references public.placement_drives on delete cascade, cohort uuid references public.campus_cohorts on delete cascade,
 check(num_nonnulls(drive,cohort)=1),unique(member,drive),unique(member,cohort)
);
create table if not exists public.hiring_rounds(
 id uuid primary key default gen_random_uuid(), application uuid not null references public.campus_applications on delete cascade,
 label text not null check(length(trim(label)) between 1 and 100), starts timestamptz not null,
 location text not null check(length(trim(location)) between 1 and 400),
 booked boolean not null default false, outcome text not null default 'Pending' check(outcome in ('Pending','Passed','Retry','Failed','Cancelled')),
 unique(application,starts)
);
create table if not exists public.hiring_tasks(
 id uuid primary key default gen_random_uuid(), drive uuid not null references public.placement_drives on delete cascade,
 prompt text not null check(length(trim(prompt)) between 1 and 5000), deadline timestamptz not null,
 examples jsonb not null check(jsonb_typeof(examples)='array' and jsonb_array_length(examples) between 1 and 30)
);
create table if not exists public.hiring_work(
 task uuid references public.hiring_tasks on delete cascade, application uuid references public.campus_applications on delete cascade,
 primary key(task,application), solution text not null check(length(trim(solution)) between 1 and 50000), submitted timestamptz not null default now(),
 grade int check(grade between 0 and 100), feedback text check(length(feedback)<=2000)
);
create table if not exists public.hiring_presence(
 member uuid primary key references auth.users on delete cascade, seen timestamptz not null
);
create or replace function public.hiring_staff(d uuid)
returns boolean language sql stable security definer set search_path=pg_catalog as $fn$
 select public.is_fde_admin() or (public.fde_session_ready() and exists(select from public.hiring_access where member=auth.uid() and drive=d));
$fn$;
create or replace function public.hiring_app(a uuid,staff_only boolean default false)
returns boolean language sql stable security definer set search_path=pg_catalog as $fn$
 select public.fde_session_ready() and exists(select from public.campus_applications c where c.id=a
 and (public.hiring_staff(c.drive) or (not staff_only and c.student=auth.uid())));
$fn$;
do $setup$
declare t text;
begin
 foreach t in array array['hiring_access','hiring_rounds','hiring_tasks','hiring_work','hiring_presence'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('drop policy if exists hiring_read on public.%I',t);
 if t<>'hiring_presence' then
 execute format('drop trigger if exists hiring_audit on public.%I',t);
 execute format('create trigger hiring_audit after insert or update or delete on public.%I for each row execute function public.log_placement_moderation()',t);
 end if;
 end loop;
end;$setup$;
grant insert,delete on public.hiring_access to authenticated;
create policy hiring_read on public.hiring_access for select to authenticated using(public.is_fde_admin() or (public.fde_session_ready() and member=auth.uid()));
drop policy if exists access_manage on public.hiring_access;
create policy access_manage on public.hiring_access to authenticated using(public.is_fde_admin()) with check(public.is_fde_admin());
create policy hiring_read on public.hiring_rounds for select to authenticated using(public.hiring_app(application));
create policy hiring_read on public.hiring_work for select to authenticated using(public.hiring_app(application));
create policy hiring_read on public.hiring_tasks for select to authenticated using(public.hiring_staff(drive) or (public.fde_session_ready() and exists(
 select from public.campus_applications a where a.drive=hiring_tasks.drive and a.student=auth.uid() and a.result<>'Not selected')));
create policy hiring_read on public.hiring_presence for select to authenticated using(public.is_fde_admin());
grant insert(application,label,starts,location),update(outcome) on public.hiring_rounds to authenticated;
drop policy if exists rounds_create on public.hiring_rounds;
create policy rounds_create on public.hiring_rounds for insert to authenticated with check(public.hiring_app(application,true) and starts>now());
drop policy if exists rounds_grade on public.hiring_rounds;
create policy rounds_grade on public.hiring_rounds for update to authenticated using(public.hiring_app(application,true)) with check(public.hiring_app(application,true));
grant insert(drive,prompt,deadline,examples) on public.hiring_tasks to authenticated;
drop policy if exists task_create on public.hiring_tasks;
create policy task_create on public.hiring_tasks for insert to authenticated with check(public.hiring_staff(drive) and deadline>now());
grant update(grade,feedback) on public.hiring_work to authenticated;
drop policy if exists work_grade on public.hiring_work;
create policy work_grade on public.hiring_work for update to authenticated using(public.hiring_app(application,true)) with check(public.hiring_app(application,true));

create or replace function public.hiring_candidates()
returns table(application uuid,drive uuid,company text,position_name text,candidate text,stage text)
language sql stable security definer set search_path=pg_catalog as $fn$
 select a.id,d.id,d.company,d.role,s.full_name,a.result from public.campus_applications a
 join public.placement_drives d on d.id=a.drive join public.campus_students s on s.student=a.student
 where public.hiring_staff(d.id) and s.status='Approved' order by d.company,s.full_name;
$fn$;
create or replace function public.hiring_compare()
returns table(department text,batch text,student_name text,roll text,solved bigint,exam_pct numeric,offers bigint)
language sql stable security definer set search_path=pg_catalog as $fn$
 select c.department,c.batch,s.full_name,s.roll_no,
 (select count(*) from jsonb_each(case when jsonb_typeof(p.payload->'codingPractice')='object' then p.payload->'codingPractice' else '{}'::jsonb end) x where x.value='true'::jsonb),
 (select round(avg(100.0*t.score/jsonb_array_length(e.paper)),1) from public.campus_attempts t join public.campus_exams e on t.exam=e.id where t.student=s.student and e.published),
 (select count(*) from public.campus_applications a where a.student=s.student and a.result='Selected')
 from public.campus_students s join public.campus_cohorts c on c.id=s.cohort left join public.user_progress p on p.user_id=s.student
 where s.status='Approved' and public.fde_session_ready() and (public.is_fde_admin() or exists(select from public.hiring_access r where r.member=auth.uid() and r.cohort=c.id))
 order by c.department,c.batch,s.full_name;
$fn$;
create or replace function public.hiring_ping()
returns void language sql security definer set search_path=pg_catalog as $fn$
 insert into public.hiring_presence(member,seen) select auth.uid(),now() where public.fde_session_ready()
 on conflict(member) do update set seen=excluded.seen;
$fn$;
create or replace function public.hiring_book(slot_id uuid,reserve boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
declare r public.hiring_rounds;
begin
 if not public.fde_session_ready() then raise exception 'Sign in required';end if;
 perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
 select h.* into strict r from public.hiring_rounds h join public.campus_applications a on a.id=h.application
 join public.campus_students s on s.student=a.student where h.id=slot_id and a.student=auth.uid() and a.result<>'Not selected'
 and s.status='Approved' and h.starts>now() and h.outcome='Pending' for update of h;
 if reserve and exists(select from public.hiring_rounds b join public.campus_applications a on a.id=b.application
 where a.student=auth.uid() and b.booked and b.outcome='Pending' and b.id<>slot_id and
 ((b.application=r.application and b.label=r.label) or b.starts=r.starts)) then raise exception 'Cancel the conflicting booking first';end if;
 update public.hiring_rounds set booked=reserve where id=slot_id;
end;$fn$;
create or replace function public.hiring_submit(task_id uuid,source_code text)
returns void language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 insert into public.hiring_work(task,application,solution)
 select t.id,a.id,source_code from public.hiring_tasks t join public.campus_applications a on a.drive=t.drive
 join public.campus_students s on s.student=a.student where t.id=task_id and t.deadline>now() and a.student=auth.uid()
 and public.fde_session_ready() and s.status='Approved' and a.result<>'Not selected';
 if not found then raise exception 'Registration required or deadline passed'; end if;
end;$fn$;

create table if not exists public.hiring_history(
 band int primary key check(band between 0 and 4), population int not null check(population>=20),
 placed int not null check(placed between 0 and population), period text not null check(length(trim(period)) between 1 and 100)
);
alter table public.hiring_history enable row level security;
revoke all on public.hiring_history from public,anon,authenticated;
grant select,insert,update,delete on public.hiring_history to authenticated;
drop policy if exists history_read on public.hiring_history;
create policy history_read on public.hiring_history for select to authenticated using(public.fde_session_ready());
drop policy if exists history_write on public.hiring_history;
create policy history_write on public.hiring_history to authenticated using(public.is_fde_admin()) with check(public.is_fde_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('fde-offers','fde-offers',false,5242880,array['application/pdf']) on conflict(id) do nothing;
do $bucket$
begin
 if exists(select from storage.buckets where id='fde-offers' and public) then raise exception 'Expected a private fde-offers bucket';end if;
end;$bucket$;
create or replace function public.hiring_letter(filename text,uploading boolean)
returns boolean language sql stable security definer set search_path=pg_catalog as $fn$
 select public.fde_session_ready() and exists(select from public.campus_applications a where filename=a.id::text||'.pdf' and a.result='Selected' and a.published_at is not null
 and (public.hiring_staff(a.drive) or (not uploading and a.student=auth.uid())));
$fn$;
drop policy if exists offer_read on storage.objects;
create policy offer_read on storage.objects for select to authenticated using(bucket_id='fde-offers' and public.hiring_letter(name,false));
drop policy if exists offer_upload on storage.objects;
create policy offer_upload on storage.objects for insert to authenticated with check(bucket_id='fde-offers' and public.hiring_letter(name,true));
create or replace function public.hiring_notice()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
declare who uuid; msg text;
begin
 if tg_table_name='hiring_tasks' then
 insert into public.student_broadcasts(recipient,title,message)
 select a.student,'New coding assessment','Open Hiring Desk. Submit by '||to_char(new.deadline at time zone 'Asia/Kolkata','DD Mon YYYY HH24:MI')||' IST.'
 from public.campus_applications a where a.drive=new.drive and a.result<>'Not selected';
 return null;
 elsif tg_table_name='campus_applications' then
 who:=new.student; msg:='Drive status changed to '||new.result||'. Open Campus Registration.';
 else
 select student into who from public.campus_applications where id=new.application;
 if tg_table_name='hiring_rounds' then
 msg:=new.label||' · '||case when new.outcome<>'Pending' then new.outcome when new.booked then 'Booked' else 'Available' end||' · '||to_char(new.starts at time zone 'Asia/Kolkata','DD Mon YYYY HH24:MI')||' IST. Open Hiring Desk.';
 else msg:='Coding assessment reviewed. Open Hiring Desk for your score.';end if;
 end if;
 insert into public.student_broadcasts(recipient,title,message) values(who,'Placement update',msg);
 return null;
end;$fn$;
drop trigger if exists notify_round on public.hiring_rounds;
create trigger notify_round after insert or update on public.hiring_rounds for each row execute function public.hiring_notice();
drop trigger if exists notify_task on public.hiring_tasks;
create trigger notify_task after insert on public.hiring_tasks for each row execute function public.hiring_notice();
drop trigger if exists notify_grade on public.hiring_work;
create trigger notify_grade after update of grade on public.hiring_work for each row execute function public.hiring_notice();
drop trigger if exists notify_status on public.campus_applications;
create trigger notify_status after update of result on public.campus_applications for each row execute function public.hiring_notice();

create or replace function public.hiring_certificate()
returns trigger language plpgsql security definer set search_path=pg_catalog as $fn$
begin
 if new.score=3 then
 insert into public.practice_certificates(student_id,challenge_id,recipient,title)
 select new.student_id,new.challenge_id,coalesce(s.name,new.nickname),c.title from public.live_challenges c
 left join public.student_profiles s on s.user_id=new.student_id where c.id=new.challenge_id
 on conflict(student_id,challenge_id) do nothing;
 end if;
 return null;
end;$fn$;
drop trigger if exists auto_certificate on public.challenge_entries;
create trigger auto_certificate after insert or update of score on public.challenge_entries for each row execute function public.hiring_certificate();
do $realtime$
begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables)
 and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='student_broadcasts') then
 alter publication supabase_realtime add table public.student_broadcasts;
 end if;
end;$realtime$;
revoke all on function public.hiring_notice(),public.hiring_certificate() from public,anon,authenticated;
do $rights$
declare signature regprocedure;
begin
 foreach signature in array array['public.hiring_staff(uuid)'::regprocedure,'public.hiring_app(uuid,boolean)'::regprocedure,
 'public.hiring_candidates()'::regprocedure,'public.hiring_compare()'::regprocedure,'public.hiring_ping()'::regprocedure,
 'public.hiring_book(uuid,boolean)'::regprocedure,'public.hiring_submit(uuid,text)'::regprocedure,'public.hiring_letter(text,boolean)'::regprocedure] loop
 execute format('revoke all on function %s from public,anon',signature);
 execute format('grant execute on function %s to authenticated',signature);
 end loop;
end;$rights$;
notify pgrst,'reload schema';
commit;

-- Apply after pulse.sql as the project owner.
begin;
create table if not exists public.studio_code(
 circle uuid primary key references public.study_circles on delete cascade,
 source text not null check(length(source)<=30000),rev bigint not null default 1,
 editor uuid default auth.uid() references auth.users on delete set null,changed timestamptz not null default now());
create table if not exists public.studio_goals(
 circle uuid references public.study_circles on delete cascade,owner uuid default auth.uid() references auth.users on delete cascade,
 alias text not null check(length(trim(alias)) between 1 and 48),goal text not null check(length(trim(goal)) between 1 and 240),
 due date not null,done boolean not null default false,primary key(circle,owner));
create table if not exists public.studio_feedback(
 id uuid primary key default gen_random_uuid(),owner uuid default auth.uid() references auth.users on delete cascade,
 round_name text not null check(length(trim(round_name)) between 1 and 150),
 feedback text not null check(length(trim(feedback)) between 1 and 3000),plan text not null check(length(trim(plan)) between 1 and 1500),
 done boolean not null default false,created timestamptz default now());
create table if not exists public.studio_promotions(
 id uuid primary key default gen_random_uuid(),yr uuid not null references public.edu_years,
 cohort uuid not null references public.campus_cohorts,semester integer not null check(semester between 1 and 11),
 due date not null,created_by uuid default auth.uid(),processed timestamptz,total int,unique(yr,cohort,semester));
do $setup$
declare t text;
begin
 foreach t in array array['studio_code','studio_goals','studio_feedback','studio_promotions'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('drop policy if exists studio_access on public.%I',t);
  execute format('grant select on public.%I to authenticated',t);
 end loop;
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables) and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='studio_code') then
  alter publication supabase_realtime add table public.studio_code;
 end if;
end;$setup$;
create policy studio_access on public.studio_code for select to authenticated using(public.pulse_member(null,circle));
create or replace function public.studio_save(grp uuid,version_no bigint,body text) returns bigint language plpgsql security definer set search_path=pg_catalog as $fn$
declare v bigint;
begin
 if public.pulse_member(null,grp) is not true then raise exception 'Join this circle first';end if;
 if version_no=0 then
  insert into public.studio_code(circle,source) values(grp,body) on conflict do nothing returning rev into v;
 else
  update public.studio_code set source=body,editor=auth.uid(),changed=clock_timestamp(),rev=rev+1 where circle=grp and rev=version_no returning rev into v;
 end if;
 return coalesce(v,0);
end;$fn$;
grant insert(circle,alias,goal,due),update(alias,goal,due,done),delete on public.studio_goals to authenticated;
drop policy if exists studio_view on public.studio_goals;
create policy studio_view on public.studio_goals for select to authenticated using(public.pulse_member(null,circle));
create policy studio_access on public.studio_goals to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.pulse_member(null,circle));
grant insert(round_name,feedback,plan),update(done),delete on public.studio_feedback to authenticated;
create policy studio_access on public.studio_feedback to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.fde_session_ready());
grant insert(yr,cohort,semester,due),delete on public.studio_promotions to authenticated;
create policy studio_access on public.studio_promotions for select to authenticated using(public.is_fde_admin());
drop policy if exists studio_plan on public.studio_promotions;
create policy studio_plan on public.studio_promotions for insert to authenticated with check(public.is_fde_admin() and public.fde_session_ready() and due>=(now() at time zone 'Asia/Kolkata')::date);
drop policy if exists studio_cancel on public.studio_promotions;
create policy studio_cancel on public.studio_promotions for delete to authenticated using(public.is_fde_admin() and public.fde_session_ready() and processed is null);
create or replace function public.studio_tick() returns void language plpgsql security definer set search_path=pg_catalog as $fn$
declare item public.studio_promotions; n int;
begin
 perform pg_advisory_xact_lock(7265120);
 for item in select p.* from public.studio_promotions p where p.processed is null and p.due<=(now() at time zone 'Asia/Kolkata')::date order by p.semester desc for update loop
  update public.edu_terms t set semester=t.semester+1 from public.campus_students s,public.edu_years y
   where s.student=t.student and s.status='Approved' and s.cohort=item.cohort and t.yr=item.yr and y.id=t.yr and not y.archived and t.semester=item.semester;
  get diagnostics n=row_count;
  update public.studio_promotions set total=n,processed=now() where id=item.id;
 end loop;
end;$fn$;
create or replace function public.studio_shortlist(job_id uuid,approved_ids uuid[]) returns integer language plpgsql security definer set search_path=pg_catalog as $fn$
declare n int;
begin
 if public.is_fde_admin() is not true or public.fde_session_ready() is not true then raise exception 'Verified administrator required';end if;
 with changed as (
  update public.campus_applications a set result='Shortlisted',published_at=now()
  from public.launch_screen() x where x.app=a.id and x.job=job_id and x.eligible and a.drive=job_id and a.result='Registered' and a.id=any(approved_ids) returning a.student)
 insert into public.student_broadcasts(recipient,title,message)
 select student,'Shortlisted','Check your application status for '||d.company||' · '||d.role from changed join public.placement_drives d on d.id=job_id;
 get diagnostics n=row_count;return n;
end;$fn$;
revoke all on function public.studio_save(uuid,bigint,text),public.studio_shortlist(uuid,uuid[]),public.studio_tick() from public,anon,authenticated;
grant execute on function public.studio_save(uuid,bigint,text),public.studio_shortlist(uuid,uuid[]) to authenticated;
do $jobs$ begin
 if exists(select from pg_extension where extname='pg_cron') then perform cron.schedule('fde-studio-promotions','10 * * * *','select public.studio_tick()'); end if;
end;$jobs$;
notify pgrst,'reload schema';
commit;

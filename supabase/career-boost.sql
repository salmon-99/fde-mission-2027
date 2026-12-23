-- After production-checks.sql, worker-vault.sql and the campus and studio migrations.
begin;
create schema if not exists career_private;
revoke all on schema career_private from public,anon,authenticated;
grant usage on schema career_private to service_role;
create table if not exists public.career_awards(
 id uuid primary key default gen_random_uuid(),student uuid not null references auth.users on delete cascade,
 problem uuid not null references public.pro_problems on delete cascade,title text not null,issued timestamptz not null default now(),unique(student,problem));
create table if not exists public.career_reviews(
 student uuid default auth.uid() references auth.users on delete cascade,topic text check(length(trim(topic)) between 1 and 120),
 due date not null,interval_days int not null check(interval_days between 1 and 90),primary key(student,topic));
create table if not exists public.career_matches(
 student uuid references auth.users on delete cascade,drive uuid references public.placement_drives on delete cascade,
 matched timestamptz default now(),primary key(student,drive));
create table if not exists public.career_whatsapp(
 student uuid primary key default auth.uid() references auth.users on delete cascade,consented timestamptz not null default now());
create table if not exists public.career_outbox(
 broadcast uuid primary key references public.student_broadcasts on delete cascade,recipient uuid not null references public.career_whatsapp on delete cascade,
 created timestamptz not null default now(),state text not null default 'pending' check(state in ('pending','processing','accepted','failed')));
do $rls$ declare t text;begin
 foreach t in array array['career_awards','career_reviews','career_matches','career_whatsapp','career_outbox'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('drop policy if exists own on public.%I',t);
 end loop;
end;$rls$;
grant select on public.career_awards,public.career_matches to authenticated;
grant select,insert(topic,due,interval_days),update(due,interval_days),delete on public.career_reviews to authenticated;
grant select,insert(student),delete on public.career_whatsapp to authenticated;
create policy own on public.career_awards for select to authenticated using(student=auth.uid() and public.fde_session_ready());
create policy own on public.career_matches for select to authenticated using(student=auth.uid() and public.fde_session_ready());
create policy own on public.career_reviews to authenticated using(student=auth.uid() and public.fde_session_ready()) with check(student=auth.uid() and public.fde_session_ready());
create policy own on public.career_whatsapp to authenticated using(student=auth.uid() and public.fde_session_ready()) with check(student=auth.uid() and public.fde_session_ready() and exists(select from public.campus_students s where s.student=auth.uid() and s.status='Approved'));
create or replace function career_private.career_award() returns trigger language plpgsql security definer set search_path=pg_catalog as $f$
begin
 if new.verdict='Passed' and new.problem is not null and new.total>0 and new.passed=new.total then
 insert into public.career_awards(student,problem,title) select new.owner,p.id,p.title from public.pro_problems p
 where p.id=new.problem and new.created>=p.starts and new.created<p.ends on conflict do nothing;
 end if;
 return new;
end;$f$;
drop trigger if exists career_award on public.pro_runs;
create trigger career_award after insert or update of verdict on public.pro_runs for each row execute function career_private.career_award();
insert into public.career_awards(student,problem,title,issued)
select r.owner,p.id,p.title,min(r.created) from public.pro_runs r join public.pro_problems p on r.problem=p.id
where r.verdict='Passed' and r.total>0 and r.passed=r.total and r.created>=p.starts and r.created<p.ends group by r.owner,p.id,p.title on conflict do nothing;
create or replace function career_private.career_alerts() returns void language plpgsql security definer set search_path=pg_catalog as $f$
begin
 with additions as (
 insert into public.career_matches(student,drive)
 select s.student,d.id from public.campus_students s join public.launch_academics a on a.student=s.student cross join public.placement_drives d
 where s.status='Approved' and d.published and d.deadline>=(now() at time zone 'Asia/Kolkata')::date
 and (d.minimum_cgpa is null or a.cgpa>=d.minimum_cgpa) and (d.max_backlogs is null or a.backlogs<=d.max_backlogs)
 and (d.graduation_year is null or a.graduation=d.graduation_year)
 and (nullif(trim(d.branches),'') is null or lower(trim(d.branches)) in ('all','any','all branches')
 or exists(select from regexp_split_to_table(d.branches,'[,;|]') b where lower(trim(b))=lower(trim(a.branch))))
 and not exists(select from public.app_user_controls c where c.user_id=s.student and not c.is_enabled)
 and not exists(select from public.campus_applications x where x.student=s.student and x.drive=d.id)
 on conflict do nothing returning student,drive)
 insert into public.student_broadcasts(recipient,title,message)
 select a.student,'New eligibility match',d.company||' · '||d.role||' · Apply by '||d.deadline||'. Verify the requirements in Campus Registration.' from additions a join public.placement_drives d on d.id=a.drive;
end;$f$;
create or replace function career_private.career_stats() returns table(company text,yr int,applications bigint,offers bigint,mean_inr numeric) language sql stable security definer set search_path=pg_catalog as $f$
 select d.company,extract(year from d.deadline)::int,count(a.id),count(*) filter(where a.result='Selected'),
 case when count(distinct a.student) filter(where a.result='Selected' and a.offer_inr is not null)>=3 or public.is_fde_admin() then round(avg(a.offer_inr) filter(where a.result='Selected')) end
 from public.placement_drives d join public.campus_applications a on a.drive=d.id
 where public.fde_session_ready() and (public.is_fde_admin() or (d.published and a.published_at is not null))
 group by 1,2 order by 2 desc,1;
$f$;
create or replace function public.career_stats() returns table(company text,yr int,applications bigint,offers bigint,mean_inr numeric) language sql stable security invoker set search_path=pg_catalog as $f$
 select * from career_private.career_stats();
$f$;
create or replace function career_private.career_enqueue() returns trigger language plpgsql security definer set search_path=pg_catalog as $f$
begin
 if exists(select from public.career_whatsapp w join auth.users u on u.id=w.student where w.student=new.recipient and u.phone_confirmed_at is not null and u.phone_confirmed_at<=w.consented)
 then insert into public.career_outbox(broadcast,recipient) values(new.id,new.recipient);end if;
 return new;
end;$f$;
drop trigger if exists career_whatsapp_alert on public.student_broadcasts;
create trigger career_whatsapp_alert after insert on public.student_broadcasts for each row execute function career_private.career_enqueue();
create or replace function career_private.career_claim() returns table(ticket uuid,destination text) language plpgsql security definer set search_path=pg_catalog as $f$
begin
 delete from public.career_outbox where created<now()-interval '30 days';
 update public.career_outbox set state='failed' where state in ('pending','processing') and created<now()-interval '24 hours';
 return query with batch as (
 select q.broadcast,regexp_replace(u.phone,'[^0-9]','','g') as phone from public.career_outbox q join auth.users u on u.id=q.recipient
 join public.career_whatsapp w on w.student=q.recipient join public.campus_students s on s.student=q.recipient
 where q.state='pending' and u.phone_confirmed_at<=w.consented and s.status='Approved' and u.phone is not null
 and not exists(select from public.app_user_controls c where c.user_id=q.recipient and not c.is_enabled)
 order by q.created limit 4 for update of q skip locked)
 update public.career_outbox q set state='processing' from batch b where b.broadcast=q.broadcast returning q.broadcast,b.phone;
end;$f$;
create or replace function public.career_claim() returns table(ticket uuid,destination text) language sql security invoker set search_path=pg_catalog as $f$
 select * from career_private.career_claim();
$f$;
revoke all on function career_private.career_claim(),public.career_claim(),career_private.career_award(),career_private.career_alerts(),career_private.career_enqueue(),career_private.career_stats(),public.career_stats() from public,anon,authenticated;
grant usage on schema career_private to authenticated;
grant execute on function public.career_stats(),career_private.career_stats() to authenticated;
grant execute on function public.career_claim(),career_private.career_claim() to service_role;
grant select(broadcast),update(state) on public.career_outbox to service_role;
do $cron$ begin
 if exists(select from pg_extension where extname='pg_cron') then perform cron.schedule('fde-eligibility','*/15 * * * *','select career_private.career_alerts()');end if;
end;$cron$;
notify pgrst,'reload schema';
commit;

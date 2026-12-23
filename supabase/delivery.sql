-- Apply after launch.sql and study-collaboration.sql. Delivery is opt-in.
begin;
create table if not exists public.delivery_preferences (
 owner uuid primary key default auth.uid() references auth.users on delete cascade,
 email_enabled boolean not null default false
);
create table if not exists public.delivery_devices (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 endpoint text unique not null check(length(endpoint) between 20 and 2048 and endpoint like 'https://%'),
 p256dh text not null check(p256dh ~ '^[A-Za-z0-9_-]{87}$'),
 auth_key text not null check(auth_key ~ '^[A-Za-z0-9_-]{22}$'),
 created timestamptz not null default now()
);
create index if not exists delivery_owner on public.delivery_devices(owner);
create table if not exists public.delivery_queue (
 id uuid primary key default gen_random_uuid(),
 broadcast uuid not null references public.student_broadcasts on delete cascade,
 recipient uuid not null references auth.users on delete cascade,
 device uuid references public.delivery_devices on delete cascade,
 state text not null default 'pending' check(state in ('pending','sending','sent','failed','cancelled')),
 attempts int not null default 0, available timestamptz not null default now(), created timestamptz not null default now()
);
create index if not exists delivery_due on public.delivery_queue(available) where state in ('pending','sending');
alter table public.delivery_preferences enable row level security;
alter table public.delivery_devices enable row level security;
alter table public.delivery_queue enable row level security;
revoke all on public.delivery_preferences,public.delivery_devices,public.delivery_queue from public,anon,authenticated;
grant select,insert,update(owner,email_enabled) on public.delivery_preferences to authenticated;
grant select,delete,insert(owner,endpoint,p256dh,auth_key) on public.delivery_devices to authenticated;
drop policy if exists self on public.delivery_preferences;
create policy self on public.delivery_preferences to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.fde_session_ready());
drop policy if exists self on public.delivery_devices;
create policy self on public.delivery_devices to authenticated using(owner=auth.uid() and public.fde_session_ready()) with check(owner=auth.uid() and public.fde_session_ready());
create or replace function public.delivery_enqueue() returns trigger language plpgsql security definer set search_path=pg_catalog as $f$
begin
 if exists(select from public.delivery_preferences where owner=new.recipient and email_enabled) then
  insert into public.delivery_queue(broadcast,recipient) values(new.id,new.recipient);
 end if;
 insert into public.delivery_queue(broadcast,recipient,device)
 select new.id,new.recipient,id from public.delivery_devices where owner=new.recipient;
 return null;
end;$f$;
drop trigger if exists delivery_enqueue on public.student_broadcasts;
create trigger delivery_enqueue after insert on public.student_broadcasts for each row execute function public.delivery_enqueue();

create or replace function public.delivery_opt_out() returns trigger language plpgsql security definer set search_path=pg_catalog as $f$
begin
 if not new.email_enabled then
  update public.delivery_queue set state='cancelled' where recipient=new.owner and device is null and state in ('pending','sending');
 end if;
 return null;
end;$f$;
drop trigger if exists delivery_opt_out on public.delivery_preferences;
create trigger delivery_opt_out after update on public.delivery_preferences for each row execute function public.delivery_opt_out();

create or replace function public.delivery_claim(mail_ready boolean,push_ready boolean)
returns table(ticket uuid,attempt integer,address text,endpoint text,p256dh text,auth_key text)
language plpgsql security definer set search_path=pg_catalog as $f$
begin
 delete from public.delivery_queue q where q.created<now()-interval '30 days';
 update public.delivery_queue q set state='failed' where q.state in ('sending','pending') and q.available<=now() and (q.attempts>=4 or q.created<now()-interval '24 hours');
 update public.delivery_queue q set state='cancelled' where q.state in ('sending','pending') and
 (exists(select from public.app_user_controls c where c.user_id=q.recipient and not c.is_enabled)
 or (q.device is null and not exists(select from public.delivery_preferences p join auth.users u on u.id=p.owner where p.owner=q.recipient and p.email_enabled and u.email_confirmed_at is not null and u.email is not null)));
 return query
 with batch as (
  select q.id from public.delivery_queue q where q.available<=now() and q.state in ('pending','sending')
  and ((q.device is null and mail_ready) or (q.device is not null and push_ready))
  order by q.available limit 8 for update skip locked
 ), claimed as (
  update public.delivery_queue q set state='sending',attempts=q.attempts+1,available=now()+interval '4 minutes'
  from batch b where q.id=b.id returning q.*
 )
 select c.id,c.attempts,case when c.device is null then u.email::text end,d.endpoint,d.p256dh,d.auth_key
 from claimed c join auth.users u on u.id=c.recipient left join public.delivery_devices d on d.id=c.device and d.owner=c.recipient;
end;$f$;
create or replace function public.delivery_finish(ticket uuid,attempt integer,outcome text)
returns void language plpgsql security definer set search_path=pg_catalog as $f$
declare old_device uuid;
begin
 if outcome='expired' then
  select device into old_device from public.delivery_queue where id=ticket and attempts=attempt and state='sending';
  delete from public.delivery_devices where id=old_device;return;
 end if;
 update public.delivery_queue set state=case when outcome='sent' then 'sent' when outcome='retry' and attempts<4 then 'pending' else 'failed' end,
 available=now()+make_interval(mins=>attempts*3) where id=ticket and attempts=attempt and state='sending';
end;$f$;
create or replace function public.delivery_monitor()
returns table(channel text,status text,total bigint) language sql stable security definer set search_path=pg_catalog as $f$
 select case when device is null then 'Email' else 'Push' end,state,count(*) from public.delivery_queue
 where public.is_fde_admin() and public.fde_session_ready() and created>=now()-interval '7 days' group by 1,2;
$f$;
revoke all on function public.delivery_enqueue(),public.delivery_opt_out(),public.delivery_claim(boolean,boolean),public.delivery_finish(uuid,integer,text),public.delivery_monitor() from public,anon,authenticated;
grant execute on function public.delivery_claim(boolean,boolean),public.delivery_finish(uuid,integer,text) to service_role;
grant execute on function public.delivery_monitor() to authenticated;
notify pgrst,'reload schema';
commit;

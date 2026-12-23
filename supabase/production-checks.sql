-- Apply after delivery.sql, pulse.sql and studio.sql. No user alerts or role changes.
begin;
create table if not exists public.fde_dispatch_health (
 singleton boolean primary key default true check(singleton),
 last_run timestamptz not null, claimed int not null, finalized int not null
);
alter table public.fde_dispatch_health enable row level security;
revoke all on public.fde_dispatch_health from public, anon, authenticated;
create or replace function public.fde_dispatch_tick(p_claimed integer,p_finalized integer)
returns void language sql security definer set search_path=pg_catalog as $f$
 insert into public.fde_dispatch_health(last_run,claimed,finalized) values(clock_timestamp(),p_claimed,p_finalized)
 on conflict(singleton) do update set last_run=excluded.last_run,claimed=excluded.claimed,finalized=excluded.finalized;
$f$;
revoke all on function public.fde_dispatch_tick(integer,integer) from public,anon,authenticated;
grant execute on function public.fde_dispatch_tick(integer,integer) to service_role;
create or replace function public.fde_release_checks()
returns table(component text,result text) language plpgsql stable security definer set search_path=pg_catalog as $f$
declare t text; jobs text[]; h public.fde_dispatch_health; active_job boolean;
begin
 if public.is_fde_admin() is not true or public.fde_session_ready() is not true then raise exception 'Verified administrator required' using errcode='42501';end if;
 foreach t in array array['study_materials','student_profiles','user_progress','student_broadcasts','delivery_queue','pulse_notes','studio_code','studio_feedback','studio_promotions'] loop
  component:=t;
  select case when c.relrowsecurity then 'RLS enabled' else 'Review row security' end into result from pg_class c where c.oid=to_regclass('public.'||t);
  result:=coalesce(result,'Missing table');return next;
 end loop;
 foreach t in array array['pg_cron','pg_net','supabase_vault'] loop
  component:=t;result:=case when exists(select from pg_extension where extname=t) then 'Installed' else 'Check extension' end;return next;
 end loop;
 jobs:=array['fde-alerts','fde-weekly-pulse','fde-studio-promotions','fde-academy-minute'];
 foreach t in array jobs loop
  component:=t;result:='Cron not installed';
  if to_regclass('cron.job') is not null then
   execute 'select bool_or(active) from cron.job where jobname=$1 and database=current_database()' into active_job using t;
   result:=case when active_job then 'Scheduled' when active_job is false then 'Paused' else 'Missing job' end;
  end if;
  return next;
 end loop;
 component:='Shared editor';result:=case when exists(select from pg_publication_tables where schemaname='public' and tablename='studio_code' and pubname='supabase_realtime') then 'Realtime enabled' else 'Polling fallback' end;return next;
 select * into h from public.fde_dispatch_health;
 component:='Notification worker';
 result:=case when h.last_run is null then 'No authenticated run recorded' when h.last_run<now()-interval '4 minutes' then 'Stale since '||h.last_run::text when h.claimed<>h.finalized then 'Queue update failed' else 'Reached queue at '||h.last_run::text end;return next;
end;$f$;
revoke all on function public.fde_release_checks() from public,anon;
grant execute on function public.fde_release_checks() to authenticated;
notify pgrst,'reload schema';
commit;

-- Use the existing per-account session key, never a client-provided login time.
alter table public.launch_logins add column signout_requested_at timestamptz;
create index if not exists launch_login_day on public.launch_logins(owner,seen);
create table public.attendance_remarks(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null default auth.uid(),
 sid text not null,
 remark text not null check(length(trim(remark)) between 1 and 1000),
 created_at timestamptz not null default now(),
 foreign key(owner,sid) references public.launch_logins(owner,sid) on delete cascade
);
create index attendance_remarks_session on public.attendance_remarks(owner,sid,created_at);
alter table public.attendance_remarks enable row level security;
revoke all on public.attendance_remarks from public,anon,authenticated;
grant select,insert(sid,remark),update(remark) on public.attendance_remarks to authenticated;
create policy own_session_remarks on public.attendance_remarks to authenticated
 using(owner=(select auth.uid()) and (select public.fde_session_ready()))
 with check(owner=(select auth.uid()) and (select public.fde_session_ready()));

create function public.attendance_signout_event() returns trigger
 language plpgsql security definer set search_path=pg_catalog as $$
begin
 if new.user_id=auth.uid() then
  update public.launch_logins set signout_requested_at=new.occurred_at
  where owner=new.user_id and sid=auth.jwt()->>'session_id';
 end if;
 return null;
end $$;
revoke all on function public.attendance_signout_event() from public,anon,authenticated;
create trigger record_attendance_signout after insert on public.admin_auth_activity
 for each row when (new.event_type='logout') execute function public.attendance_signout_event();

create function public.my_attendance_visits(p_day date)
 returns table(sid text,login_at timestamptz,logout_at timestamptz,is_current boolean,remarks jsonb)
 language plpgsql security definer set search_path=pg_catalog as $$
begin
 if public.fde_session_ready() is not true then raise exception 'Sign in required' using errcode='42501';end if;
 if not exists(select 1 from public.launch_logins l where l.owner=auth.uid() and l.sid=auth.jwt()->>'session_id') then
  perform public.launch_session();
 end if;
 return query select l.sid,l.seen,
  case when s.id is null then l.signout_requested_at end,
  l.sid=(auth.jwt()->>'session_id'),
  coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'remark',r.remark,'created_at',r.created_at) order by r.created_at,r.id)
   from public.attendance_remarks r where r.owner=l.owner and r.sid=l.sid),'[]'::jsonb)
 from public.launch_logins l left join auth.sessions s on s.user_id=l.owner and s.id::text=l.sid
 where l.owner=auth.uid() and l.seen>=p_day::timestamp at time zone 'Asia/Kolkata'
  and l.seen<(p_day+1)::timestamp at time zone 'Asia/Kolkata'
 order by l.seen desc,l.sid;
end $$;
revoke all on function public.my_attendance_visits(date) from public,anon;
grant execute on function public.my_attendance_visits(date) to authenticated;
notify pgrst,'reload schema';

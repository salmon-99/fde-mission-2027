-- Run after supabase/admin-dashboard.sql. Attendance uses Asia/Kolkata dates.
begin;
create table if not exists public.fde_daily_attendance (
  user_id uuid not null references auth.users(id) on delete cascade,
  attendance_date date not null,
  first_sign_in timestamptz not null,
  last_sign_in timestamptz not null,
  primary key (user_id, attendance_date)
);
alter table public.fde_daily_attendance enable row level security;
revoke all on public.fde_daily_attendance from public, anon, authenticated;

create or replace function public.fde_capture_sign_in()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
begin
  if new.last_sign_in_at is null then return new; end if;
  if tg_op = 'UPDATE' then
    if new.last_sign_in_at is not distinct from old.last_sign_in_at then return new; end if;
  end if;
  insert into public.fde_daily_attendance(user_id, attendance_date, first_sign_in, last_sign_in)
  values (new.id, (new.last_sign_in_at at time zone 'Asia/Kolkata')::date,
          new.last_sign_in_at, new.last_sign_in_at)
  on conflict (user_id, attendance_date) do update
    set first_sign_in = least(fde_daily_attendance.first_sign_in, excluded.first_sign_in),
        last_sign_in = greatest(fde_daily_attendance.last_sign_in, excluded.last_sign_in);
  return new;
end;
$$;
revoke all on function public.fde_capture_sign_in() from public, anon, authenticated;
drop trigger if exists fde_capture_sign_in on auth.users;
create trigger fde_capture_sign_in after insert or update of last_sign_in_at on auth.users
for each row execute function public.fde_capture_sign_in();

-- Recover recorded login events and the latest Auth sign-in where available.
with known_sign_ins as (
  select user_id, occurred_at as signed_in_at from public.admin_auth_activity where event_type = 'login'
  union all
  select id, last_sign_in_at from auth.users where last_sign_in_at is not null
)
insert into public.fde_daily_attendance(user_id, attendance_date, first_sign_in, last_sign_in)
select user_id, (signed_in_at at time zone 'Asia/Kolkata')::date, min(signed_in_at), max(signed_in_at)
from known_sign_ins group by user_id, (signed_in_at at time zone 'Asia/Kolkata')::date
on conflict (user_id, attendance_date) do update
  set first_sign_in = least(fde_daily_attendance.first_sign_in, excluded.first_sign_in),
      last_sign_in = greatest(fde_daily_attendance.last_sign_in, excluded.last_sign_in);

create or replace function public.fde_attendance_month(p_month date, p_user_id uuid default null)
returns table(attendance_date date, status text, first_sign_in timestamptz, last_sign_in timestamptz)
language plpgsql stable security definer
set search_path = pg_catalog, public, auth
as $$
declare
  target_id uuid := coalesce(p_user_id, auth.uid());
  today_ist date := (now() at time zone 'Asia/Kolkata')::date;
  month_start date;
  account_start date;
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  if target_id <> auth.uid() and not public.is_fde_admin() then
    raise exception 'Admin access required';
  end if;
  if p_month is null then raise exception 'Month required'; end if;
  month_start := date_trunc('month', p_month::timestamp)::date;
  select (u.created_at at time zone 'Asia/Kolkata')::date into account_start
    from auth.users u where u.id = target_id;
  if account_start is null then raise exception 'User not found'; end if;
  return query
    select d.day::date,
      case when a.user_id is not null then 'Present'
           when d.day::date = today_ist then 'Pending' else 'Absent' end::text,
      a.first_sign_in, a.last_sign_in
    from generate_series(greatest(month_start, account_start)::timestamp,
      least((month_start + interval '1 month - 1 day')::date, today_ist)::timestamp,
      interval '1 day') as d(day)
    left join public.fde_daily_attendance a on a.user_id = target_id and a.attendance_date = d.day::date
    order by d.day desc;
end;
$$;
revoke all on function public.fde_attendance_month(date, uuid) from public, anon;
grant execute on function public.fde_attendance_month(date, uuid) to authenticated;
commit;

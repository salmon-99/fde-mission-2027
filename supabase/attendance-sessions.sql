-- Run after attendance.sql and admin-dashboard.sql.
begin;
create table if not exists public.fde_attendance_remarks (
  login_event_id bigint primary key references public.admin_auth_activity(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  remark text not null check (char_length(remark) <= 1000),
  updated_at timestamptz not null default now()
);
alter table public.fde_attendance_remarks enable row level security;
revoke all on public.fde_attendance_remarks from public, anon, authenticated;

create or replace function public.fde_attendance_sessions(p_date date, p_user_id uuid default null)
returns table(login_event_id bigint, signed_in timestamptz, signed_out timestamptz, remark text)
language plpgsql stable security definer
set search_path = pg_catalog, public, auth
as $$
declare target_id uuid := coalesce(p_user_id, auth.uid());
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  if target_id <> auth.uid() and not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  if p_date is null then raise exception 'Date required'; end if;
  return query
    select a.id, a.occurred_at,
      case when n.event_type = 'logout' then n.occurred_at else null end,
      case when target_id = auth.uid() then coalesce(r.remark, '') else '' end
    from public.admin_auth_activity a
    left join lateral (
      select b.event_type, b.occurred_at from public.admin_auth_activity b
      where b.user_id = a.user_id and (b.occurred_at, b.id) > (a.occurred_at, a.id)
      order by b.occurred_at, b.id limit 1
    ) n on true
    left join public.fde_attendance_remarks r on r.login_event_id = a.id
    where a.user_id = target_id and a.event_type = 'login'
      and (a.occurred_at at time zone 'Asia/Kolkata')::date = p_date
    order by a.occurred_at desc, a.id desc;
end;
$$;
create or replace function public.fde_save_attendance_remark(p_login_event_id bigint, p_remark text)
returns void language plpgsql security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  if char_length(coalesce(p_remark, '')) > 1000 then raise exception 'Remark too long'; end if;
  if not exists (select 1 from public.admin_auth_activity a where a.id = p_login_event_id
    and a.user_id = auth.uid() and a.event_type = 'login') then
    raise exception 'Own login event required';
  end if;
  insert into public.fde_attendance_remarks(login_event_id, user_id, remark, updated_at)
  values (p_login_event_id, auth.uid(), coalesce(p_remark, ''), now())
  on conflict (login_event_id) do update set remark = excluded.remark, updated_at = now();
end;
$$;
revoke all on function public.fde_attendance_sessions(date, uuid) from public, anon;
revoke all on function public.fde_save_attendance_remark(bigint, text) from public, anon;
grant execute on function public.fde_attendance_sessions(date, uuid) to authenticated;
grant execute on function public.fde_save_attendance_remark(bigint, text) to authenticated;
commit;

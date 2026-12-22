-- FDE Mission 2027 admin dashboard and website access controls.
-- Run once in Supabase SQL Editor. The initial administrator is allowlisted by email.
-- After this migration, admin tools can also be delegated using the Admin role.

create table if not exists public.admin_auth_activity (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('login', 'logout')),
  occurred_at timestamptz not null default now()
);
create index if not exists admin_auth_activity_occurred_at_idx
  on public.admin_auth_activity (occurred_at desc);
alter table public.admin_auth_activity enable row level security;
revoke all on public.admin_auth_activity from anon, authenticated;

create table if not exists public.app_user_controls (
  user_id uuid primary key references auth.users(id) on delete cascade,
  app_role text not null default 'student' check (app_role in ('student', 'admin')),
  is_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.app_user_controls enable row level security;
revoke all on public.app_user_controls from anon, authenticated;

insert into public.app_user_controls(user_id, app_role, is_enabled)
select id, case when lower(email) = 'salmonpamidi57@gmail.com' then 'admin' else 'student' end, true
from auth.users
on conflict (user_id) do nothing;

create or replace function public.is_fde_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'salmonpamidi57@gmail.com'
    or exists (
      select 1 from public.app_user_controls c
      where c.user_id = auth.uid() and c.app_role = 'admin' and c.is_enabled
    );
$$;

create or replace function public.get_my_account_access()
returns table(is_enabled boolean, app_role text, is_admin boolean)
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select coalesce(c.is_enabled, true),
         case when lower(coalesce(auth.jwt() ->> 'email', '')) = 'salmonpamidi57@gmail.com'
              then 'admin' else coalesce(c.app_role, 'student') end,
         public.is_fde_admin()
  from (select auth.uid() as user_id) me
  left join public.app_user_controls c on c.user_id = me.user_id
  where me.user_id is not null;
$$;

create or replace function public.log_my_auth_activity(p_event_type text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  if p_event_type not in ('login', 'logout') then raise exception 'Unsupported activity event'; end if;
  insert into public.admin_auth_activity(user_id, event_type) values (auth.uid(), p_event_type);
end;
$$;

create or replace function public.admin_user_count()
returns bigint
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  return (select count(*) from auth.users);
end;
$$;

create or replace function public.admin_list_users()
returns table(user_id uuid, user_email text, created_at timestamptz, last_sign_in_at timestamptz, app_role text, is_enabled boolean)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  return query
    select u.id, coalesce(u.email, '')::text, u.created_at, u.last_sign_in_at,
           case when lower(coalesce(u.email, '')) = 'salmonpamidi57@gmail.com' then 'admin'
                else coalesce(c.app_role, 'student') end::text,
           coalesce(c.is_enabled, true)
    from auth.users u
    left join public.app_user_controls c on c.user_id = u.id
    order by u.created_at desc;
end;
$$;

create or replace function public.admin_set_user_controls(p_user_id uuid, p_app_role text, p_is_enabled boolean)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  if p_app_role not in ('student', 'admin') then raise exception 'Role must be student or admin'; end if;
  if p_is_enabled is null then raise exception 'Access status is required'; end if;
  if exists (select 1 from auth.users u where u.id = p_user_id and lower(coalesce(u.email, '')) = 'salmonpamidi57@gmail.com') then
    raise exception 'The primary administrator account is protected';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then raise exception 'User not found'; end if;
  insert into public.app_user_controls(user_id, app_role, is_enabled, updated_at)
  values (p_user_id, p_app_role, p_is_enabled, now())
  on conflict (user_id) do update set app_role = excluded.app_role, is_enabled = excluded.is_enabled, updated_at = now();
end;
$$;

create or replace function public.admin_recent_auth_activity(p_limit integer default 500)
returns table(user_email text, event_type text, occurred_at timestamptz)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  return query
    select coalesce(u.email, 'Deleted account')::text, a.event_type, a.occurred_at
    from public.admin_auth_activity a
    left join auth.users u on u.id = a.user_id
    order by a.occurred_at desc limit greatest(1, least(coalesce(p_limit, 500), 1000));
end;
$$;

create or replace function public.admin_auth_activity_trends(p_days integer default 30)
returns table(day date, logins bigint, logouts bigint, unique_signins bigint)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare v_days integer := greatest(7, least(coalesce(p_days, 30), 90));
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  return query
    with days as (
      select generate_series(current_date - (v_days - 1), current_date, interval '1 day')::date as d
    ), activity as (
      select a.occurred_at::date as d,
             count(*) filter (where a.event_type = 'login') as logins,
             count(*) filter (where a.event_type = 'logout') as logouts,
             count(distinct a.user_id) filter (where a.event_type = 'login') as unique_signins
      from public.admin_auth_activity a
      where a.occurred_at >= current_date - (v_days - 1)
      group by a.occurred_at::date
    )
    select days.d, coalesce(activity.logins, 0), coalesce(activity.logouts, 0), coalesce(activity.unique_signins, 0)
    from days left join activity on activity.d = days.d order by days.d;
end;
$$;

create or replace function public.admin_user_growth(p_days integer default 30)
returns table(day date, new_users bigint)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare v_days integer := greatest(7, least(coalesce(p_days, 30), 90));
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  return query
    with days as (
      select generate_series(current_date - (v_days - 1), current_date, interval '1 day')::date as d
    ), growth as (
      select u.created_at::date as d, count(*) as new_users
      from auth.users u
      where u.created_at >= current_date - (v_days - 1)
      group by u.created_at::date
    )
    select days.d, coalesce(growth.new_users, 0)
    from days left join growth on growth.d = days.d order by days.d;
end;
$$;

revoke all on function public.is_fde_admin() from public, anon;
revoke all on function public.get_my_account_access() from public, anon;
revoke all on function public.log_my_auth_activity(text) from public, anon;
revoke all on function public.admin_user_count() from public, anon;
revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.admin_set_user_controls(uuid, text, boolean) from public, anon;
revoke all on function public.admin_recent_auth_activity(integer) from public, anon;
revoke all on function public.admin_auth_activity_trends(integer) from public, anon;
revoke all on function public.admin_user_growth(integer) from public, anon;

grant execute on function public.get_my_account_access() to authenticated;
grant execute on function public.log_my_auth_activity(text) to authenticated;
grant execute on function public.admin_user_count() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_user_controls(uuid, text, boolean) to authenticated;
grant execute on function public.admin_recent_auth_activity(integer) to authenticated;
grant execute on function public.admin_auth_activity_trends(integer) to authenticated;
grant execute on function public.admin_user_growth(integer) to authenticated;


-- Capture useful site actions without storing form fields or user-entered content.
create table if not exists public.user_activity_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (
    event_type in ('page_view', 'click', 'form_submit', 'toggle', 'selection')
  ),
  page_name text not null default '',
  action_label text not null default '',
  occurred_at timestamptz not null default now()
);

create index if not exists user_activity_events_occurred_at_idx
  on public.user_activity_events (occurred_at desc);
alter table public.user_activity_events enable row level security;
revoke all on public.user_activity_events from anon, authenticated;

create or replace function public.record_my_user_activity(
  p_event_type text,
  p_page text,
  p_label text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign-in required';
  end if;

  if p_event_type not in ('page_view', 'click', 'form_submit', 'toggle', 'selection') then
    raise exception 'Unsupported activity event';
  end if;

  insert into public.user_activity_events(user_id, event_type, page_name, action_label)
  values (
    auth.uid(),
    p_event_type,
    left(regexp_replace(coalesce(p_page, ''), '[[:cntrl:]]', '', 'g'), 120),
    left(regexp_replace(coalesce(p_label, ''), '[[:cntrl:]]', '', 'g'), 100)
  );
end;
$$;

create or replace function public.admin_recent_user_activity(
  p_limit integer default 1000
)
returns table(
  user_email text,
  event_type text,
  page_name text,
  action_label text,
  occurred_at timestamptz
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_fde_admin() then
    raise exception 'Admin access required';
  end if;

  return query
    select events.user_email,
           events.event_type,
           events.page_name,
           events.action_label,
           events.occurred_at
    from (
      select coalesce(u.email, 'Deleted account')::text as user_email,
             a.event_type::text as event_type,
             'Authentication'::text as page_name,
             case when a.event_type = 'login' then 'Signed in'
                  else 'Signed out' end::text as action_label,
             a.occurred_at as occurred_at
      from public.admin_auth_activity a
      left join auth.users u on u.id = a.user_id

      union all

      select coalesce(u.email, 'Deleted account')::text as user_email,
             e.event_type::text as event_type,
             e.page_name,
             e.action_label,
             e.occurred_at
      from public.user_activity_events e
      left join auth.users u on u.id = e.user_id
    ) events
    order by events.occurred_at desc
    limit greatest(1, least(coalesce(p_limit, 1000), 2000));
end;
$$;

revoke all on function public.record_my_user_activity(text, text, text)
  from public, anon;
revoke all on function public.admin_recent_user_activity(integer)
  from public, anon;
grant execute on function public.record_my_user_activity(text, text, text)
  to authenticated;
grant execute on function public.admin_recent_user_activity(integer)
  to authenticated;

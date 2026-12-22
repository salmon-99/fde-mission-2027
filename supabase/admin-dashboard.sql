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


-- Ensure the admin overview can inspect only aggregate progress fields.
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_progress enable row level security;
drop policy if exists "Users read their own progress" on public.user_progress;
create policy "Users read their own progress"
  on public.user_progress for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users insert their own progress" on public.user_progress;
create policy "Users insert their own progress"
  on public.user_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users update their own progress" on public.user_progress;
create policy "Users update their own progress"
  on public.user_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update on public.user_progress to authenticated;

create or replace function public.admin_user_progress_overview()
returns table(
  user_email text,
  updated_at timestamptz,
  completed_items bigint,
  total_items bigint,
  progress_percent integer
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
  with counts as (
    select u.id,
           coalesce(u.email, '')::text as email,
           p.updated_at,
           coalesce((
             select count(*)
             from jsonb_each(
               case when jsonb_typeof(p.payload -> 'checks') = 'object'
                    then p.payload -> 'checks' else '{}'::jsonb end
             ) item
             where item.value = 'true'::jsonb
           ), 0)
           +
           coalesce((
             select count(*)
             from jsonb_each(
               case when jsonb_typeof(p.payload -> 'readinessChecks') = 'object'
                    then p.payload -> 'readinessChecks' else '{}'::jsonb end
             ) item
             where item.value = 'true'::jsonb
           ), 0) as completed,
           coalesce((
             select count(*)
             from jsonb_each(
               case when jsonb_typeof(p.payload -> 'checks') = 'object'
                    then p.payload -> 'checks' else '{}'::jsonb end
             )
           ), 0)
           +
           coalesce((
             select count(*)
             from jsonb_each(
               case when jsonb_typeof(p.payload -> 'readinessChecks') = 'object'
                    then p.payload -> 'readinessChecks' else '{}'::jsonb end
             )
           ), 0) as total
    from auth.users u
    left join public.user_progress p on p.user_id = u.id
  )
  select counts.email,
         counts.updated_at,
         counts.completed,
         counts.total,
         case when counts.total = 0 then 0
              else round(counts.completed::numeric * 100 / counts.total)::integer end
  from counts
  order by counts.email;
end;
$$;

-- Flag unusual successful-login bursts and activity bursts.
-- Failed password attempts are not available to a static browser app's trusted audit log.
create or replace function public.admin_security_alerts(p_days integer default 7)
returns table(user_email text, alert_type text, details text, occurred_at timestamptz)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 7), 90));
begin
  if not public.is_fde_admin() then
    raise exception 'Admin access required';
  end if;

  return query
  with login_windows as (
    select a.user_id,
           a.occurred_at,
           count(*) over (
             partition by a.user_id
             order by a.occurred_at
             range between interval '15 minutes' preceding and current row
           ) as login_count
    from public.admin_auth_activity a
    where a.event_type = 'login'
      and a.occurred_at >= now() - make_interval(days => v_days)
  ),
  login_alerts as (
    select distinct on (w.user_id)
           w.user_id,
           'Rapid sign-ins'::text as alert_type,
           (w.login_count::text || ' successful sign-ins within 15 minutes')::text as details,
           w.occurred_at
    from login_windows w
    where w.login_count >= 5
    order by w.user_id, w.occurred_at desc
  ),
  activity_alerts as (
    select e.user_id,
           'Activity burst'::text as alert_type,
           (count(*)::text || ' actions within a 10-minute window')::text as details,
           max(e.occurred_at) as occurred_at
    from public.user_activity_events e
    where e.occurred_at >= now() - make_interval(days => v_days)
    group by e.user_id, date_bin(interval '10 minutes', e.occurred_at, timestamptz '2000-01-01')
    having count(*) >= 60
  ),
  combined as (
    select * from login_alerts
    union all
    select * from activity_alerts
  )
  select coalesce(u.email, 'Deleted account')::text,
         combined.alert_type,
         combined.details,
         combined.occurred_at
  from combined
  left join auth.users u on u.id = combined.user_id
  order by combined.occurred_at desc;
end;
$$;

create table if not exists public.admin_announcements (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.admin_announcements enable row level security;
revoke all on public.admin_announcements from anon, authenticated;

create or replace function public.get_active_announcements()
returns table(id bigint, title text, body text, created_at timestamptz)
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select a.id, a.title, a.body, a.created_at
  from public.admin_announcements a
  where a.is_active
  order by a.created_at desc
  limit 10;
$$;

create or replace function public.admin_list_announcements()
returns table(id bigint, title text, body text, is_active boolean, created_at timestamptz)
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
    select a.id, a.title, a.body, a.is_active, a.created_at
    from public.admin_announcements a
    order by a.created_at desc
    limit 100;
end;
$$;

create or replace function public.admin_save_announcement(
  p_id bigint,
  p_title text,
  p_body text,
  p_is_active boolean
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_fde_admin() then
    raise exception 'Admin access required';
  end if;
  if length(trim(coalesce(p_title, ''))) < 2 then
    raise exception 'Announcement title must contain at least 2 characters';
  end if;
  if length(trim(coalesce(p_body, ''))) < 2 then
    raise exception 'Announcement message must contain at least 2 characters';
  end if;

  if p_id is null then
    insert into public.admin_announcements(title, body, is_active, created_by)
    values (left(trim(p_title), 120), left(trim(p_body), 2000), coalesce(p_is_active, true), auth.uid());
  else
    update public.admin_announcements
    set title = left(trim(p_title), 120),
        body = left(trim(p_body), 2000),
        is_active = coalesce(p_is_active, false),
        updated_at = now()
    where id = p_id;
    if not found then
      raise exception 'Announcement not found';
    end if;
  end if;
end;
$$;

create or replace function public.admin_delete_announcement(p_id bigint)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_fde_admin() then
    raise exception 'Admin access required';
  end if;
  delete from public.admin_announcements where id = p_id;
end;
$$;

revoke all on function public.admin_user_progress_overview() from public, anon;
revoke all on function public.admin_security_alerts(integer) from public, anon;
revoke all on function public.get_active_announcements() from public, anon;
revoke all on function public.admin_list_announcements() from public, anon;
revoke all on function public.admin_save_announcement(bigint, text, text, boolean) from public, anon;
revoke all on function public.admin_delete_announcement(bigint) from public, anon;

grant execute on function public.admin_user_progress_overview() to authenticated;
grant execute on function public.admin_security_alerts(integer) to authenticated;
grant execute on function public.get_active_announcements() to authenticated;
grant execute on function public.admin_list_announcements() to authenticated;
grant execute on function public.admin_save_announcement(bigint, text, text, boolean) to authenticated;
grant execute on function public.admin_delete_announcement(bigint) to authenticated;


-- Offset pagination lets the admin browse older events without a fixed history cap.
create or replace function public.admin_recent_user_activity(
  p_limit integer,
  p_offset integer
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
    limit greatest(1, least(coalesce(p_limit, 100), 500))
    offset greatest(0, coalesce(p_offset, 0));
end;
$$;

revoke all on function public.admin_recent_user_activity(integer, integer)
  from public, anon;
grant execute on function public.admin_recent_user_activity(integer, integer)
  to authenticated;


-- Daily progress history stores counts only, not notes or other private payload fields.
create table if not exists public.user_progress_snapshots (
  user_id uuid not null references auth.users(id) on delete cascade,
  snapshot_day date not null default current_date,
  completed_items integer not null default 0,
  total_items integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key(user_id, snapshot_day)
);
alter table public.user_progress_snapshots enable row level security;
revoke all on public.user_progress_snapshots from anon, authenticated;

create or replace function public.record_my_progress_snapshot()
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_payload jsonb;
  v_completed integer;
  v_total integer;
  v_ready_completed integer;
  v_ready_total integer;
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  select p.payload into v_payload
    from public.user_progress p where p.user_id = auth.uid();
  if v_payload is null then return; end if;

  select count(*) filter (where item.value = 'true'::jsonb), count(*)
  into v_completed, v_total
  from jsonb_each(
    case when jsonb_typeof(v_payload -> 'checks') = 'object'
         then v_payload -> 'checks' else '{}'::jsonb end
  ) item;

  select count(*) filter (where item.value = 'true'::jsonb), count(*)
  into v_ready_completed, v_ready_total
  from jsonb_each(
    case when jsonb_typeof(v_payload -> 'readinessChecks') = 'object'
         then v_payload -> 'readinessChecks' else '{}'::jsonb end
  ) item;
  v_completed := coalesce(v_completed, 0) + coalesce(v_ready_completed, 0);
  v_total := coalesce(v_total, 0) + coalesce(v_ready_total, 0);

  insert into public.user_progress_snapshots(user_id, snapshot_day, completed_items, total_items, updated_at)
  values (auth.uid(), current_date, coalesce(v_completed, 0), coalesce(v_total, 0), now())
  on conflict (user_id, snapshot_day) do update
    set completed_items = excluded.completed_items,
        total_items = excluded.total_items,
        updated_at = now()
    where public.user_progress_snapshots.updated_at < now() - interval '1 hour';
end;
$$;

create or replace function public.admin_user_progress_trend(
  p_user_email text,
  p_days integer default 30
)
returns table(day date, completed_items integer, total_items integer, progress_percent integer)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_days integer := greatest(7, least(coalesce(p_days, 30), 90));
  v_user_id uuid;
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  select u.id into v_user_id
    from auth.users u where lower(u.email) = lower(p_user_email) limit 1;
  if v_user_id is null then return; end if;

  return query
    select s.snapshot_day, s.completed_items, s.total_items,
           case when s.total_items = 0 then 0
                else round(s.completed_items::numeric * 100 / s.total_items)::integer end
    from public.user_progress_snapshots s
    where s.user_id = v_user_id
      and s.snapshot_day >= current_date - (v_days - 1)
    order by s.snapshot_day;
end;
$$;

create or replace function public.admin_inactive_users(p_days integer default 14)
returns table(user_email text, last_sign_in_at timestamptz, progress_updated_at timestamptz, inactive_days integer)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 14), 365));
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;

  return query
    select coalesce(u.email, '')::text,
           u.last_sign_in_at,
           p.updated_at,
           greatest(0, floor(extract(epoch from (now() - greatest(
             coalesce(u.last_sign_in_at, u.created_at),
             coalesce(p.updated_at, u.created_at)
           ))) / 86400)::integer)
    from auth.users u
    left join public.user_progress p on p.user_id = u.id
    where greatest(
      coalesce(u.last_sign_in_at, u.created_at),
      coalesce(p.updated_at, u.created_at)
    ) < now() - make_interval(days => v_days)
    order by greatest(
      coalesce(u.last_sign_in_at, u.created_at),
      coalesce(p.updated_at, u.created_at)
    ) asc
    limit 500;
end;
$$;

-- Invitation status is derived from Supabase Auth invitation and confirmation timestamps.
drop function if exists public.admin_list_users();
create function public.admin_list_users()
returns table(
  user_id uuid,
  user_email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  app_role text,
  is_enabled boolean,
  invite_status text
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  return query
    select u.id,
           coalesce(u.email, '')::text,
           u.created_at,
           u.last_sign_in_at,
           case when lower(coalesce(u.email, '')) = 'salmonpamidi57@gmail.com'
                then 'admin' else coalesce(c.app_role, 'student') end::text,
           coalesce(c.is_enabled, true),
           case
             when u.confirmed_at is not null then 'Accepted'
             when u.invited_at is not null and u.invited_at < now() - interval '7 days' then 'Expired'
             when u.invited_at is not null then 'Pending'
             else 'Unconfirmed'
           end::text
    from auth.users u
    left join public.app_user_controls c on c.user_id = u.id
    order by u.created_at desc;
end;
$$;
revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- Announcement reads are attributed to the signed-in user.
create table if not exists public.admin_announcement_reads (
  announcement_id bigint not null references public.admin_announcements(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key(announcement_id, user_id)
);
alter table public.admin_announcement_reads enable row level security;
revoke all on public.admin_announcement_reads from anon, authenticated;

drop function if exists public.get_active_announcements();
create function public.get_active_announcements()
returns table(id bigint, title text, body text, created_at timestamptz, is_read boolean)
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select a.id, a.title, a.body, a.created_at, (r.user_id is not null)
  from public.admin_announcements a
  left join public.admin_announcement_reads r
    on r.announcement_id = a.id and r.user_id = auth.uid()
  where a.is_active
  order by a.created_at desc
  limit 10;
$$;

create or replace function public.mark_announcement_read(p_announcement_id bigint)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  if not exists (
    select 1 from public.admin_announcements
    where id = p_announcement_id and is_active
  ) then raise exception 'Announcement is not active'; end if;

  insert into public.admin_announcement_reads(announcement_id, user_id)
  values (p_announcement_id, auth.uid())
  on conflict (announcement_id, user_id) do nothing;
end;
$$;

create or replace function public.admin_announcement_read_counts()
returns table(announcement_id bigint, readers bigint)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;
  return query
    select a.id, count(r.user_id)
    from public.admin_announcements a
    left join public.admin_announcement_reads r on r.announcement_id = a.id
    group by a.id
    order by a.id desc;
end;
$$;

revoke all on function public.record_my_progress_snapshot() from public, anon;
revoke all on function public.admin_user_progress_trend(text, integer) from public, anon;
revoke all on function public.admin_inactive_users(integer) from public, anon;
revoke all on function public.get_active_announcements() from public, anon;
revoke all on function public.mark_announcement_read(bigint) from public, anon;
revoke all on function public.admin_announcement_read_counts() from public, anon;
grant execute on function public.record_my_progress_snapshot() to authenticated;
grant execute on function public.admin_user_progress_trend(text, integer) to authenticated;
grant execute on function public.admin_inactive_users(integer) to authenticated;
grant execute on function public.get_active_announcements() to authenticated;
grant execute on function public.mark_announcement_read(bigint) to authenticated;
grant execute on function public.admin_announcement_read_counts() to authenticated;


create or replace function public.admin_overdue_daily_tasks(p_days integer default 30)
returns table(user_email text, overdue_items bigint, oldest_due_date text)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 365));
begin
  if not public.is_fde_admin() then raise exception 'Admin access required'; end if;

  return query
    select coalesce(u.email, '')::text,
           count(*)::bigint,
           min(substring(item.key from 2 for 10))
    from public.user_progress p
    join auth.users u on u.id = p.user_id
    cross join lateral jsonb_each(
      case when jsonb_typeof(p.payload -> 'checks') = 'object'
           then p.payload -> 'checks' else '{}'::jsonb end
    ) item
    where item.key ~ '^d[0-9]{4}-[0-9]{2}-[0-9]{2}[0-9]+$'
      and item.value = 'false'::jsonb
      and substring(item.key from 2 for 10) < current_date::text
      and substring(item.key from 2 for 10) >= (current_date - v_days)::text
    group by u.id, u.email
    order by min(substring(item.key from 2 for 10)) asc;
end;
$$;
revoke all on function public.admin_overdue_daily_tasks(integer) from public, anon;
grant execute on function public.admin_overdue_daily_tasks(integer) to authenticated;

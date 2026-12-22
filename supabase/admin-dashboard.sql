-- Admin dashboard for FDE Mission 2027.
-- Run once in Supabase SQL Editor. Only salmonpamidi57@gmail.com can read the count and activity.
-- Login/logout rows are recorded only after this migration has been applied.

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

create or replace function public.log_my_auth_activity(event_type text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign-in required';
  end if;
  if event_type not in ('login', 'logout') then
    raise exception 'Unsupported activity event';
  end if;

  insert into public.admin_auth_activity(user_id, event_type)
  values (auth.uid(), event_type);
end;
$$;

revoke all on function public.log_my_auth_activity(text) from public, anon;
grant execute on function public.log_my_auth_activity(text) to authenticated;

create or replace function public.admin_user_count()
returns bigint
language plpgsql
stable
security definer
set search_path = pg_catalog, auth
as $$
begin
  if lower(coalesce(auth.jwt() ->> 'email', '')) <> 'salmonpamidi57@gmail.com' then
    raise exception 'Admin access required';
  end if;
  return (select count(*) from auth.users);
end;
$$;

revoke all on function public.admin_user_count() from public, anon;
grant execute on function public.admin_user_count() to authenticated;

create or replace function public.admin_recent_auth_activity(p_limit integer default 50)
returns table(user_email text, event_type text, occurred_at timestamptz)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if lower(coalesce(auth.jwt() ->> 'email', '')) <> 'salmonpamidi57@gmail.com' then
    raise exception 'Admin access required';
  end if;

  return query
    select coalesce(u.email, 'Deleted account')::text, a.event_type, a.occurred_at
    from public.admin_auth_activity a
    left join auth.users u on u.id = a.user_id
    order by a.occurred_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 100));
end;
$$;

revoke all on function public.admin_recent_auth_activity(integer) from public, anon;
grant execute on function public.admin_recent_auth_activity(integer) to authenticated;

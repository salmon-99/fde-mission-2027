-- Cross-device progress sync for FDE Mission 2027.
-- Run this once in Supabase SQL Editor. Each signed-in user can access only their own row.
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

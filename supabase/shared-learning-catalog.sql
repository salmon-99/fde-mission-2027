create table public.fde_shared_catalog_settings (
 id integer primary key check (id=1),
 all_courses boolean not null default true,
 shared_roadmaps boolean not null default true
);
insert into public.fde_shared_catalog_settings(id) values (1);
alter table public.fde_shared_catalog_settings enable row level security;
revoke all on public.fde_shared_catalog_settings from anon, authenticated;
grant select, update on public.fde_shared_catalog_settings to authenticated;
create policy shared_settings_read on public.fde_shared_catalog_settings for select to authenticated using (true);
create policy shared_settings_admin_update on public.fde_shared_catalog_settings for update to authenticated using (public.is_fde_admin()) with check (public.is_fde_admin());

create table public.fde_shared_roadmaps (
 id uuid primary key default gen_random_uuid(),
 source_owner uuid not null references auth.users(id),
 source_key text not null,
 title text not null check (char_length(title) between 1 and 90),
 description text not null default '' check (char_length(description)<=400),
 stages jsonb not null check (jsonb_typeof(stages)='array' and jsonb_array_length(stages) between 1 and 20),
 updated_at timestamptz not null default now(),
 unique(source_owner,source_key)
);
alter table public.fde_shared_roadmaps enable row level security;
revoke all on public.fde_shared_roadmaps from anon, authenticated;
grant select, insert, update, delete on public.fde_shared_roadmaps to authenticated;
create policy shared_roadmaps_read on public.fde_shared_roadmaps for select to authenticated using (
 public.is_fde_admin() or exists (select 1 from public.fde_shared_catalog_settings s where s.id=1 and s.shared_roadmaps)
);
create policy shared_roadmaps_admin on public.fde_shared_roadmaps for all to authenticated
 using (public.is_fde_admin()) with check (public.is_fde_admin());
-- Upgrade existing course resource links for Roadmap and creator metadata.
-- Run once after the course_resource_links table exists.
begin;
alter table public.course_resource_links
  add column if not exists creator_name text;
alter table public.course_resource_links
  add column if not exists owner_shared boolean not null default false;
alter table public.course_resource_links
  drop constraint if exists course_resource_links_category_check;
alter table public.course_resource_links
  add constraint course_resource_links_category_check
  check (category in ('Channels','Notebooks','PDFs','Videos','Links','Instagram','Roadmap'));
alter table public.course_resource_links
  drop constraint if exists course_resource_links_creator_name_check;
alter table public.course_resource_links
  add constraint course_resource_links_creator_name_check
  check (creator_name is null or char_length(trim(creator_name)) between 1 and 100);
grant insert(title,subject,category,url,creator_name,owner_shared),
      update(title,subject,category,url,creator_name,owner_shared,approved)
  on public.course_resource_links to authenticated;
notify pgrst,'reload schema';
commit;

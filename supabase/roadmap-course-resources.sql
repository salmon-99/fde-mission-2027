-- Existing course-resource tables already carry resource ownership and visibility.
-- Widen only the allowed resource categories to support Roadmap; keep all RLS,
-- column grants, existing data, and all other constraints unchanged.
begin;
alter table public.course_resource_links
  drop constraint if exists course_resource_links_category_check;
alter table public.course_resource_links
  add constraint course_resource_links_category_check
  check (category in ('Channels','Notebooks','PDFs','Videos','Links','Instagram','Roadmap'));
notify pgrst,'reload schema';
commit;

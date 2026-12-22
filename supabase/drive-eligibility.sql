-- Run after placement-drives.sql
begin;
alter table public.placement_drives
  add column if not exists branches text check (char_length(branches) <= 200),
  add column if not exists graduation_year integer check (graduation_year between 2000 and 2100),
  add column if not exists minimum_cgpa numeric(4,2) check (minimum_cgpa between 0 and 10);
notify pgrst, 'reload schema';
commit;

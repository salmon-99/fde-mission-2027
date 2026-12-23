-- Jobs from academy.sql, launch.sql, career-release.sql and career-center.sql.
-- Existing jobs with these names are updated in place for this database owner.
begin;
select cron.schedule('fde-academy-minute','* * * * *','select public.edu_tick()');
select cron.schedule('fde-offer-deadlines','15 * * * *','select public.launch_remind()');
select cron.schedule('fde-weekly-performance','30 1 * * 1','select public.pro_weekly_job()');
select cron.schedule('fde-weekly-pdf','30 1 * * 1','select public.cc_weekly()');
commit;

# Placement Live

Open the [student dashboard](https://salmon-99.github.io/fde-mission-2027/), [admin dashboard](https://salmon-99.github.io/fde-mission-2027/admin.html) or [recruiter desk](https://salmon-99.github.io/fde-mission-2027/recruiter.html). The browser update and the Supabase update deploy separately.

## Activate the database and workers

1. Back up the target database. Check the existing [Workshop prerequisites](WORKSHOP.md), [Academy setup](ACADEMY_SETUP.md) and [production notification setup](PRODUCTION.md). The installation requires the campus, hiring, career release, collaboration, mentor, launch and academy modules and [delivery.sql](supabase/delivery.sql). Keep existing data. Skip already installed prerequisites.
2. Enable Supabase Cron, then run the complete [pulse.sql](supabase/pulse.sql) in the SQL Editor as project owner. It can be rerun after enabling Cron. It does not create accounts or assign roles.
3. From the updated project directory linked to the correct Supabase project, deploy both workers. The judge validates the user session internally. The notification worker checks its delivery secret. Keep credentials in Supabase secrets only.

```sh
npx supabase functions deploy code-judge --no-verify-jwt
npx supabase functions deploy notify --no-verify-jwt
```

4. Configure the isolated Judge0 service with JUDGE_URL and JUDGE_TOKEN. Follow [production delivery setup](PRODUCTION.md) for Resend, sender verification, Vault and delivery Cron. For AI, start Ollama with a compatible model and allow the portal origin. Test connectivity in AI Settings.
5. Check scheduling in the SQL Editor.

```sql
select jobname, schedule, active from cron.job where jobname like 'fde-%';
select week, created, db_bytes, failed from public.pulse_snapshots order by week desc limit 4;
```

The weekly job runs on Monday at 02:00 UTC (07:30 IST with the default UTC scheduler). The first report appears after its first run. It counts weekday login days, excludes approved leave on absent days, and includes department performance, database size and recent failed deliveries. Snapshots contain student records and are restricted to administrators. Review retention with the placement office. Running public.pulse_weekly() manually may enqueue real emails. Digest enrollment requires an approved campus profile, weekly subscription and email preference. Delivery requires a confirmed email address.

## Try it with test accounts

- **Dashboard** — Select a day for practice details. Take the guided tour, or open Placement Live → My Workspace to restart it, change the first sidebar group and choose four mobile shortcuts. These preferences and coding targets are device-specific.
- **Interview Panel** — Supply a role or project and skill level. Answer three interview or viva questions, generate a practice assignment or roadmap, or tailor a resume with a job description. Review the generated text before using it.
- **Tournament Arena** — An admin first publishes coding challenges under Coding contests and results, then groups challenges under Multiplayer tournaments. Students join with public aliases and submit to the named challenges in Code Lab. Only runs during the tournament after joining count. Share solutions voluntarily in Code Lab for discussion. CPU time sums all tests and memory shows the highest reported KB. Older runs and missing runner metrics have no measurements.
- **Learning Network** — Save private notes, then refresh and reopen them on another device. Test concurrent edits. Use Study Groups to join a circle, then post a meeting link. Jitsi, Meet, Teams and Zoom open externally. Mentor listings are opt-in. The timeline shows certificates and first challenge passes.
- **Drive Rooms** — Published drive discussions are visible to signed-in members. Keep private details out of posts and approved alumni referral listings. Compare offers locally. Submit and review referrals through Career Requests.
- **Check-in** — Approved students who registered or were shortlisted can generate a five-minute, single-use QR pass. Admins or assigned drive staff choose the drive in Drive check-in and live queue. Read a QR photo using a compatible browser or enter the pass code. Verify the student's identity before check-in. Queue updates and standings poll about every ten seconds while visible. Students see their own queue entry. Test with a second unrelated account.
- **Permissions** — Assign recruiter access per drive. Use Academic staff roles for scoped academic permissions. Full administrators manage tournaments and historical attendance reports. Avoid granting full admin access to routine staff.

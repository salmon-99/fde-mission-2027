# Study Workshop upgrade

## Activate the update

Use the existing [Career Center installation](CAREER_CENTER.md). Back up your project first. Run [workshop.sql](supabase/workshop.sql) once in the Supabase SQL Editor as the database owner. It extends admin write logging for existing application tables. Rerun after installing additional modules. Earlier activity cannot be reconstructed. Keep Cron enabled for the existing offer reminders, including the hourly fde-offer-deadlines job. Check it with the query below.

```sql
select jobname, active from cron.job where jobname = 'fde-offer-deadlines';
select event, created_at from public.placement_audit order by id desc limit 10;
```

In the linked project, deploy the updated judge so custom practice tests can compare standard output, including empty output.

```sh
npx supabase functions deploy code-judge
```

The function requires the existing isolated Judge0 service with JUDGE_URL and JUDGE_TOKEN in Edge Function secrets. Use [Local AI setup](LOCAL_AI_SETUP.md) for Ollama. Never put runner credentials in the website.

## Student workflows

- **Workshop → Practice Coach** provides follow-up questions, guided coding hints, resume bullet rewrites, company preparation, mistake revision and technical communication feedback. Hints are selected from five fixed questions. Inspect the revision input before sending it to Ollama.
- **Code Lab** runs Python, Java, C and C++. Practice supports up to five custom cases per batch. Each case consumes a runner request. There is a six-run limit per minute. Output comparison ignores outer whitespace. Compare two of the last 100 submissions by line number. Share only code you want other signed-in members to review. Stop sharing to remove it from the shared feed.
- **Daily Challenge** lets you solve yesterday’s missed task after passing today. Recovery restores streak continuity without adding challenge points. **Learning Journal** shows accuracy from up to 2,000 new challenge runs and custom checks on this browser. Timed sessions count elapsed time, including breaks, and are assigned to the finish date in India. Discard an abandoned session. Journal entries and session history use per-account local storage. Export before clearing browser data.
- **Dashboard → Customize dashboard** supports dragging or moving rows. **Study Planner** lets you drag sessions to other days or use the Move selector. Overlaps are rejected.
- **Offline bookshelf** accepts local PDF and text files up to 25 MB each. Download authorized copies first. Open the bookshelf online, wait for the ready message, bookmark its exact URL and add your files. Test offline before relying on it. Saved files use IndexedDB and are available across logins in this browser profile. Use a personal device and remove private copies when finished. This feature does not cache the authenticated portal.
- **Achievement Showcase** collects valid certificates, badges and completed challenges. Publishing via the existing portfolio and badge controls remains optional.
- Use **Company Questions** and **Interview Experiences** for previous questions. Simulate academic eligibility in **Career Toolkit**. **Career Requests** tracks internships, certificates, referrals and changes to booked interviews. **Application Centre** shows offer dates. Existing in-app reminders cover unanswered offers due within 48 hours.

## Administrator workflows

- Open **Approvals and inactivity alerts** to review queues and inactive accounts. Review each request in its original panel. The existing reminder action requires confirmation.
- **Bulk course certificates** filters approved recipients by name or roll number. Only checked visible students are included. Duplicate student and course pairs are skipped.
- **Feature controls, reminders and audit** toggles optional portal pages after refresh. These are UI controls. Database permissions remain separate.
- **Admin audit history** pages through recorded writes in groups of 100. Search by table, event or actor UUID. Logging covers existing moderation triggers and additional authenticated administrator inserts, updates and deletes on matching application tables. Reads, database-owner actions without a user session and external services are outside its scope.

## Backup and restore

The existing [Windows backup procedure](HIRING_SETUP.md) creates public-schema archives. These exclude authentication accounts, file contents, roles and grants. Keep encrypted copies and maintain separate full Supabase backups. Admin JSON exports cover selected tables only.

Use PowerShell with PostgreSQL client tools. Run from the repository root. The following creates a backup, finds the latest archive and inspects it without restoring.

```powershell
.\tools\backup.ps1
$archive = Get-ChildItem "$env:LOCALAPPDATA\FDE-Backups\*.dump" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
.\tools\restore-staging.ps1 -Archive $archive.FullName
```

Restore trusted archives only. Use a separate local test server with no production connections. Prepare fde_restore on 127.0.0.1 port 54322 with an empty public schema, matching auth schema and account IDs, roles, extensions and required non-public dependencies. Configure a local postgres entry in pgpass.conf. Run the following in a fresh PowerShell process.

```powershell
.\tools\restore-staging.ps1 -Archive "C:\Backups\fde-example.dump" -Restore
```

The script targets local staging only and uses a single transaction. Check row counts and referential integrity, then review grants before any wider access. No production restore is performed. Use the provider recovery process for a full project restore.

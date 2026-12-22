# FDE hiring release

## Enable the new features

Use the Supabase project configured in assets/supabase-config.js. Install the existing modules first, including campus.sql, student-workspace.sql, career-hub.sql and study-collaboration.sql and their prerequisites. If those are installed, run only [supabase/hiring.sql](supabase/hiring.sql) in the Supabase SQL editor. This migration runs in one transaction. It adds tables, access rules, triggers, a private PDF bucket and a Realtime publication entry. Review any pre-existing broad Storage policies that could cover all buckets before storing real offers. Keep service keys out of Git and browser code.

1. Sign in to admin.html. Under Recruiter and faculty access, select an existing verified Supabase account and a drive for a recruiter or a batch for faculty. Revoke the assignment there when work ends. Admin and student access still use the existing account controls. Mentors use Mentors and moderation. A staff assignment is additive. Use a dedicated staff account separate from applicants.
2. Staff sign in at recruiter.html with Supabase email and password, including authenticator verification when enabled. Admins see all drives. Recruiters see approved applicants on assigned drives and can propose individual slots, record outcomes, assign coding tasks, review code and upload PDF offers after admin selection. Faculty see comparisons only for assigned cohorts. The admin retains selection control. Sign out on shared computers.
3. Students use Campus Registration first, then Hiring Desk. Enter the same round name for alternative times. Only one pending slot per application and round can be booked. Identical start times conflict across drives. Calendar exports reserve 30 minutes for interviews and include a reminder 30 minutes before timed events. Import the ICS file in your calendar and allow alerts. Re-import after changes and remove cancelled events manually.
4. Coding tasks use JavaScript solve(input) with public JSON examples. Example runs use the existing sandboxed browser runner. Submit once before the database deadline. Recruiters review source as text and assign 0–100. Never run candidate submissions on a privileged machine. Selected students can download their private offer from Hiring Desk. The first upload is final in the UI. Check the candidate and PDF before uploading. Existing files require controlled administrator handling in Supabase Storage.
5. Notifications use student_broadcasts with Realtime and a one-minute fallback check. Use Targeted announcements for bulk messages. Existing suspicious sign-in alerts flag unusual login frequency. Online users estimates activity from visible tabs within two minutes. It cannot establish attendance. Existing campus-mail email setup is separate, as described in CAMPUS_SETUP.md.
6. Historical placement estimates require completed batches with pre-placement readiness scores calculated by the same formula. In admin enter total students and those placed in each band, with a minimum of 20 students per band. Save one combined aggregate per band. The estimate shows the historical group rate only. Do not use it to select or reject an applicant.
7. Practice certificates are generated after a perfect live challenge entry. Existing qualifying entries can still be claimed under Digital Certificates. Practice tracking uses the portal's LeetCode and GeeksforGeeks checklists, not external password access. Dashboard shortcuts link to the existing AI, practice and certificate tools. Start your configured local Ollama model for AI features. Voice input requires browser speech support and permission. Use Ctrl+K or Cmd+K to focus search and Escape to leave it. The existing installable app provides offline questions. Hiring operations require a connection.

## Daily backup on Windows

Install PostgreSQL client tools matching the server major version or newer and add their bin folder to PATH. Download and extract the source archive. Keep configuration files outside the repository. Restrict access to your Windows account. Use an encrypted local drive. In the Supabase Connect dialog, use the direct connection or session pooler for pg_dump. Configure the following two files with the corresponding host, port, database and user.

`%APPDATA%\postgresql\pg_service.conf`

```ini
[fde]
host=YOUR_DATABASE_HOST
port=5432
dbname=postgres
user=YOUR_DATABASE_USER
sslmode=require
```

`%APPDATA%\postgresql\pgpass.conf`

```text
YOUR_DATABASE_HOST:5432:postgres:YOUR_DATABASE_USER:YOUR_DATABASE_PASSWORD
```

Use a trusted account with access to all application rows. Escape literal colons and backslashes in the password according to libpq rules. In PowerShell at the extracted repository root, review the script then run

```powershell
.\tools\backup.ps1 -Install
Get-ScheduledTaskInfo -TaskName 'FDE Campus Daily Backup'
```

The first run must create an archive and verify its contents list before scheduling daily runs at 8 PM local time under the signed-in Windows account. Leave the PC available and signed in at backup time. Run without -Install for a manual backup. Check %LOCALAPPDATA%\FDE-Backups and available disk space regularly. No archives are automatically deleted. These are public-schema dumps, including private student records and question keys. Supabase Auth accounts, Storage files, roles and grants require separate backup and recovery plans. Test restoration in an isolated compatible database with required Auth references before relying on the archives.

## Verification checklist

Use separate test accounts. Confirm a recruiter with drive A cannot read or change drive B, faculty cannot grade, a student cannot download a different student's PDF and revoked staff lose access on refresh. Book and cancel a test slot, submit and grade sample code, verify the inbox and inspect the downloaded calendar. Confirm expired assessments reject submission and certificates issue only for qualifying scores. Verify that the backup task runs when scheduled.

# Career Studio release

The [student portal](https://salmon-99.github.io/fde-mission-2027/), [recruiter workspace](https://salmon-99.github.io/fde-mission-2027/recruiter.html) and [admin dashboard](https://salmon-99.github.io/fde-mission-2027/admin.html) use the same Supabase project.

## Installation

1. Confirm the previous [Placement Live setup](PULSE.md) is installed. Back up your database before migrating. The new migration depends on the existing campus, academy, launch, circle and session functions.
2. Enable Supabase Cron. Run all of [supabase/studio.sql](supabase/studio.sql) in the SQL Editor as project owner. Rerunning after enabling Cron is supported. This installation does not promote, shortlist or email anyone.
3. Verify the hourly promotion job and shared editor publication.

```sql
select jobname, schedule, active from cron.job where jobname='fde-studio-promotions';
select pubname,tablename from pg_publication_tables
 where pubname='supabase_realtime' and tablename='studio_code';
```

The shared editor also checks for changes every five seconds. If the publication is unavailable, use the Supabase Realtime settings to enable studio_code. Only circle members can read the shared file. Keep private data and credentials out of it.

4. Reuse AI Settings and the existing code-judge Edge Function with its isolated Judge0 service. No new Edge Functions are required. The Academy scheduler handles due revision tasks. Email and push delivery still require the existing [notification setup](PRODUCTION.md).

## Student walkthrough

| Where | What to try |
|---|---|
| Practice Studio | Try a group discussion, English conversation or salary negotiation. Type or use supported browser dictation, then finish for feedback. Speech recognition can use an external browser provider. Coaching evaluates the transcript. |
| Practice Studio | Compare two careers, analyze a job against your resume or debug code. Review generated advice and test patches yourself. |
| Coding Studio → Shared editor | Join a Study Group. Two members can edit the same file. Saves are versioned. If edits overlap, review the other draft, merge your text and choose which version to keep. This is whole-file synchronization. |
| Coding Studio → Git playground | Simulate branch, commit, push, pull request and merge locally. No remote repository is modified. |
| Coding Studio → Company mock test | Four original practice problems with 20-minute timers and sample checks. Practice results are local. These are unofficial exercises and do not affect hiring. |
| Growth Plan | Download a CSV preparation report, set a circle commitment, schedule three adaptive reviews, and keep private interview action items. Meet partners through Career Center. |
| Dashboard | Open Customize dashboard to reorder widgets, toggle visibility and change shortcuts. The bell counts unread items and refreshes when messages arrive, with periodic checks. |
| Goals and Rewards | Earn points for qualifying certificates, coding and exams. Redeem badges. |
| Campus Exams and Hiring Desk | Take scheduled drive assessments and download offer PDFs. Respond under Campus Registration. Check registered offer originals under Career Center. |
| Install App and language menu | Install where supported. English, Hindi, Telugu and Gujarati cover navigation and selected controls. Some instructions, content and admin screens remain in English. |

## Staff walkthrough

- Recruiters can register companies, view their applicant overview, set eligibility rules, score interviews, prepare letters and upload PDF offers for assigned drives.
- **Live examination monitor** refreshes every ten seconds while visible. It shows attempt state, saved answer counts and tab visibility events. It does not record webcams. A tab change alone cannot establish misconduct.
- **Eligibility shortlist** applies existing drive rules to approved registered candidates. Check self-reported information, deselect any applicants needing review, then confirm. Only eligible checked applications are updated and notified. Other applications stay unchanged.
- **Code similarity review** compares same-language submissions for one challenge using token overlap, up to 300 recent runs and the latest per student. Investigate similarities manually. Common templates can trigger matches.
- **Duplicate account review** flags possible matches without merging accounts. For bulk registration use Departments, batches and approvals. Excel or CSV headers are email, name, roll, department and batch. Import at most 500 existing accounts per file after validation. Keep roll numbers formatted as text.
- **Schedule semester promotion** targets the selected cohort and active academic year. Only approved students in the exact source semester move up one step. Check eligibility before scheduling. The job runs at minute 10 of each hour, using the India date. Cancel pending schedules before processing. Each cohort, year and source semester can run once. Archived years are skipped and recorded with zero changes.
- **Placement outcomes** filters applications by drive and exports a PNG chart. Counts refer to applications, not unique students.

Test with separate student and staff accounts before a live drive. Never use production shortlisting or promotion for a test.

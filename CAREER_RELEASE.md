# FDE career release

## Activation

1. Use the Supabase project already connected to the portal. This incremental update depends on the previous [campus](CAMPUS_SETUP.md) and [hiring](HIRING_SETUP.md) releases, including the admin, mentor, student workspace, collaboration, drive eligibility and placement-plus migrations. Do not recreate the database. Back it up before applying changes.
2. In Supabase, enable Cron (pg_cron) for weekly reports. Open SQL Editor and run [career-release.sql](supabase/career-release.sql) as the project database administrator. If Cron is off the remainder installs and the admin can rebuild last week manually. Enable Cron and rerun the same file to schedule it. The Monday job runs at 01:30 UTC (07:00 India time on a UTC scheduler). Check Cron for fde-weekly-performance.
3. Confirm that the fde-verification bucket is private and that no older permissive storage policies grant access to other users' documents. Verification uploads are PDF only, up to 5 MB. Retain documents only as long as required. Delete orphaned uploads in Storage if an upload succeeds but the request fails. Test permissions with separate accounts before using real documents.
4. Refresh the student, staff and admin pages. Use the Career tools navigation group. Local AI features require Ollama and a model as in the existing Local AI Assistant. Voice input depends on browser permissions and speech service availability. GitHub preview uses public API data and can hit unauthenticated request limits.

## Optional code execution service

Code Lab requires a dedicated isolated Judge0 CE server supporting synchronous submissions, HTTPS and X-Auth-Token. Use a maintained, patched, sandboxed deployment with execution networking disabled, no sensitive mounts or credentials, resource limits and request quotas. Do not run candidate code directly on the web or database server. Do not use a public demonstration runner for student work. The server receives source and standard input, including contest inputs. The Edge Function compares output with hidden expected results.

In Supabase Edge Function secrets set JUDGE_URL to the HTTPS base URL (without /submissions) and JUDGE_TOKEN to the private token. Never commit tokens. From the extracted repository root run

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy code-judge --no-verify-jwt
```

The function verifies the supplied bearer token with Supabase Auth and checks fde_session_ready before accessing the judge. This covers projects using asymmetric signing keys. CORS is configured for https://salmon-99.github.io. Confirm Judge0 language IDs C 50, C++ 54, Java 62, Python 71 match the server. Adjust the mapping in supabase/functions/code-judge/index.ts before deployment if needed. Use Java class Main. There is a basic per-user six-runs-per-minute check. Configure a provider quota as well.

## Feature guide

| Page | Actions |
| --- | --- |
| AI Practice Studio | Match a job description, review pasted interview answers, generate and grade a five-question company practice test, prioritize weak topics, draft a Classic or Modern resume, and practise spoken or typed English. AI scores are estimates. Check factual accuracy before sharing. |
| Career Toolkit | Preview GitHub and choose projects, then load the draft in Public Portfolio for publication. Calculate credit-weighted CGPA across up to eight semesters. Check structured requirements and pin a drive countdown. Confirm written criteria separately. Compare fixed pay, variable pay, deductions and living costs. |
| Daily Challenge | Earn 10 points per solved day and 50 bonus points per uninterrupted seven-day milestone. These practice rewards are not verified credentials. |
| Career Requests | Submit a private PDF for manual review, send a text resume to a registered drive, request a new interview time, or submit internship completion details for placement-office confirmation. Approved records can be printed as portal certificates. They do not replace employer credentials. Members may suggest alumni referrals for moderation. Approved referral text is visible to signed-in members. Do not submit private contact details. |
| Recruiter portal | Staff assigned to the drive can shortlist a registered applicant from the submitted resume, give feedback or approve a replacement interview time. Reviewers cannot approve their own requests. |
| Code Lab | Run practice programs or enter timed contests. Hidden tests compare trimmed output. Review the last 100 personal runs. Opt in to share code and receive comments. Active contest code stays private until the contest ends. |
| Admin | Use Career requests and verification, Coding contests and results, Live activity and access history, Automated weekly reports, Department targets and Scheduled maintenance. Department targets count unique approved students with accepted offers. Approval and suspension history starts at installation. |
| Weekly Reports | Approved students can see activity counts, submissions, successful contest runs and published exam averages for completed weeks. Reports are in-app, not emailed. |

Campus Exams warns students before recording hidden-tab events. A tab change is a limited browser signal, not evidence of wrongdoing. No camera, audio or screen recording is added. Maintenance is a scheduled interface pause checked every 30 seconds. It does not disable database APIs, stop assessment clocks or block administrator access. Avoid exam windows.

## Smoke checks after installation

Use synthetic data and separate student, recruiter and administrator accounts. Check private PDF access, cross-drive denial, replacement booking conflicts, shortlisted status, and the feedback notification. In Code Lab use a simple sum problem with a hidden pair such as [{"input":"2 3","output":"5"}]. Confirm students cannot read test rows, grade themselves or share open contest submissions. Check the previous-week rebuild, calendar and countdown, and test a short maintenance window before announcing downtime.

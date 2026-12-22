# FDE launch update

## Install on the existing project

1. Back up the existing database. This migration extends the previous [placement suite](PLACEMENT_SUITE.md), [career release](CAREER_RELEASE.md), [hiring](HIRING_SETUP.md) and [campus](CAMPUS_SETUP.md) modules. It also expects setup.sql, admin-dashboard.sql, mentor-tools.sql, placement-plus.sql, drive-eligibility.sql, study-collaboration.sql and their prerequisites. Do not rerun old migrations over later ones.
2. Enable **Cron** in Supabase for automatic reminders. In the same Supabase project, open SQL Editor, run [supabase/launch.sql](supabase/launch.sql) as the database owner, then reload the website. If Cron was off, enable it and repeat this migration. Check for the hourly fde-offer-deadlines job. Applicants receive an immediate in-app notification on publication and one additional reminder inside the last 48 hours if the job runs before expiry. The server prevents late replies. Email is separate.
3. Test with student, recruiter and admin accounts using sample data before handling real applications. The update does not enroll accounts in MFA or publish certificates by itself.

## Where to find the features

| Page | What to do |
| --- | --- |
| Placement Coach | Start Ollama with the model configured in Local AI Assistant. Use placement chat, difficulty-based coding problems, resume keyword suggestions, interview follow-ups, a 30-day checklist, pasted study material summaries, aptitude quizzes or weekly coaching. The last 30 chat exchanges and challenge progress are stored in this browser per account. Clear history on shared devices. Verify AI results yourself. |
| Coding Profiles | Enter public usernames, follow profile links, bookmark HTTPS problems and record solved or retry attempts for topic accuracy. Revision dates use one day for retries and seven days for solved problems. These attempts are self-reported. |
| Competition Hub | Opt in with a nickname. Code Lab contests rank distinct passed problems per language, then fewer attempts. Daily and weekly boundaries use India time. Coding Battle has peer invitations. Admin → Coding contests and results can repeat an assessment daily or weekly for up to 30 rounds. Repeated rounds reuse the test cases. Use separate challenges for independent assessments. Code execution requires the previously documented Judge0 deployment. |
| Dashboard and Study Planner | Set a target role, view readiness components, customize dashboard widgets, schedule recurring study times and check interview tasks. The conflict check compares weekly study slots on the same day. The existing Placement Calendar handles drive and interview events. |
| Reviews and Ideas | Rate accessible study materials and submit or vote on member-visible ideas. Admins manage the status of requests and can moderate reviews. Do not post sensitive details. |
| Course Credentials | Use another student's shared skill ID from Learning Passport to endorse it. Admins confirm course completion and select approved students for bulk issuance. Use the certificate link to print a QR-enabled PDF. Anyone with the random verification link can read the recipient name, course, issue date and revocation status. Only issue with appropriate authorization. Course names must be unique per student. Revoked records can be reinstated. |
| Application Centre | Enter academic data to check registered drives. Review placement policies, waitlist positions, offer deadlines, feedback and the application timeline. Use Career Requests for private document verification and Campus Registration to respond to an offer. |
| Recruiter portal | Use Eligibility, scheduling and feedback to edit assigned drive rules, filter approved applicants, create staggered slots, set waitlist numbers or send candidate-visible feedback. Rules accept comma-separated branch codes, graduation year, CGPA and backlog limits. Blank rules are unrestricted. Confirm self-reported academic data and supporting documents independently. A waitlist entry does not automatically select an applicant. |
| Admin reporting | Live placement statistics use Realtime with periodic refresh. Monthly comparison groups by drive deadline, department and batch. Choose columns for the Excel export. The branding panel displays table sizes and accounts inactive for 14 days for outreach only. It does not make placement decisions. |
| Security History | View portal-observed sessions and browser labels. The alert flags several sessions in 15 minutes or different browser labels within ten minutes. Review with Session Manager. These signals can have benign causes. |
| Appearance | Apply light, dark, ocean and plum themes. The mobile shortcut bar and new page names include English, Hindi, Telugu and Gujarati labels. Some detailed forms remain in English. |

## Optional public coding profile data

Profile links work with usernames. Live totals require a provider you are authorized to use. The coding-profile function accepts server-side configuration only. Never put provider tokens in browser JavaScript, SQL, Git or chat.

- Set LEETCODE_PROFILE_URL and GFG_PROFILE_URL to the HTTPS endpoints you use, including a literal {username} placeholder. For example, https://profiles.example.org/leetcode/{username} shows the format. The example host is not a service. Set LEETCODE_PROFILE_TOKEN or GFG_PROFILE_TOKEN only if the provider uses bearer authentication. The endpoint must return a JSON integer in solved, totalSolved, solvedProblem, info.totalProblemsSolved or info.totalProblemsSolvedCount. Use an adapter if your provider differs.
- For the annual GitHub graph, set GITHUB_PUBLIC_STATS_TOKEN in the Edge Function secrets. Use a dedicated public-data-only token without access to private repositories. Without the token, the portal displays recent public events for the last 28 days, limited to 300 events. This is a different metric from GitHub contributions.
- Configure platform request limits to protect provider quotas. The Edge Function verifies the caller using Supabase Auth and fde_session_ready. Its allowed browser origin is https://salmon-99.github.io. In the extracted project root, run

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy coding-profile --no-verify-jwt
```

## Authentication and admin controls

In Admin → Branding, policies, security and usage, set the portal name, trusted HTTPS logo, announcement text and expiry, or placement policy. The logo is fetched by members' browsers. A saved announcement appears once per revision per browser account.

Two-step enforcement defaults to off. Enable TOTP in Supabase Auth first. Enroll your admin account in Account Security, sign in with the authenticator, and verify recovery access and a second administrator before enabling it. The switch requires an AAL2 session. Users without a factor are prompted to enroll at the student sign-in page. The setting applies at sign-in and to operations protected by fde_session_ready. It does not globally invalidate existing access tokens or rewrite every legacy table policy. Review any older direct grants and policies separately. Test the full enrollment and recovery flow on a staging project.

## Verification

Local test runs used temporary PostgreSQL with simulated Supabase Auth and Storage schemas. The migration ran twice. Checks covered applicant isolation, rule changes, multi-slot scheduling, reminder deduplication, expiry rejection, anonymous certificate lookup and revocation, and the administrator MFA requirement. DOM and provider tests used sample data and mock services. Confirm Cron, actual Auth enrollment, RLS, external data providers, AI generation, QR scanning and spreadsheet export on your own project after setup.

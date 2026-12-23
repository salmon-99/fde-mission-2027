# Career Center

Open **Academy → Career Center** after signing in. The dashboard also links to it. Existing profiles, contests and applications stay in their current modules.

## Database upgrade

1. Back up the Supabase project. Confirm [Launch](LAUNCH_SETUP.md) and [Academy](ACADEMY_SETUP.md) are installed. If the previous Academy migration is still pending, complete it first.
2. Enable Cron in Supabase Integrations. Run [career-center.sql](supabase/career-center.sql) in SQL Editor as the database owner. The migration creates an initial PDF for the last complete week. Rerunning it preserves saved reports and registrations.
3. Check the schedule and latest report.

```sql
select jobname, schedule, active from cron.job where jobname='fde-weekly-pdf';
select week_start, created, octet_length(document) as pdf_bytes
from public.cc_reports order by week_start desc limit 5;
```

The job runs Monday at 01:30 UTC (07:00 IST) on the default Supabase timezone. It saves aggregate PDFs in the admin dashboard. It does not email them. Use the Admin notification center to review login alerts, open grievances and registrations. Seen status is per browser. The timeline shows 100 recent events. Use the existing activity log for older entries. Online users reflects the last two minutes of presence. Security alerts are review signals. Department and batch statistics are in Campus placement analytics.

## Student and staff workflows

- **Interview and resume** uses [local Ollama](LOCAL_AI_SETUP.md). The existing voice page uses browser speech features, which may send audio to your browser provider. Typed answers work too. Voice reviews are added to Interview Reports. Reports can be saved as text. AI scores are practice estimates. AI Study Planner uses quiz results and upcoming rounds to plan daily blocks. Job description match opens the resume comparison tool.
- **Coding practice** connects to Coding Profiles, Coding Battle, Daily Challenge, Company Prep and Code Lab. Enter a public handle and choose Connect or sync. The last 20 successful totals per platform are stored on the current browser, filtered by handle. The leaderboard refreshes every 30 seconds while visible. Students must opt into rankings.
- **Student services** includes the readiness estimate, QR ID, printable and downloadable certificates, leaderboard, study partners and public portfolio. Search for study partners privately by topic, or opt into the signed-in directory. Other members can see your nickname, topics, group, study time and account identifier. Remove your listing whenever you wish. Issued certificates can be downloaded as PNG or printed to PDF. Scan the QR to check current validity.
- **Placement tools** ranks published, open drives using overlapping skill and role words. Internship classification uses the role title. The salary tool compares gross fixed, recurring and first-year cash. Application Centre shows published decisions and round dates. Hiring Desk allows booking assigned interview slots. Alumni Sessions uses published appointments.
- **Offer verification** requires a selected campus application. An administrator confirms the original with the employer, then chooses Verify offer letters and registers that PDF. Only its SHA-256 fingerprint and registration information are stored. The student can check the exact file under Verify offer PDF. A mismatch may result from editing or re-saving. A match demonstrates identical bytes, and does not independently prove the employer is legitimate. Administrators can withdraw a registration.

## Coding providers

If the existing coding-profile function is not deployed, use the Supabase CLI in the linked repository.

```sh
npx supabase functions deploy coding-profile
```

In Edge Function secrets set LEETCODE_PROFILE_URL and GFG_PROFILE_URL to authorized HTTPS provider endpoints containing the literal placeholder {username}. Each endpoint should return a JSON object with an integer solved field. LEETCODE_PROFILE_TOKEN and GFG_PROFILE_TOKEN are optional bearer credentials. For GitHub's annual contribution calendar configure GITHUB_PUBLIC_STATS_TOKEN with minimal access for public data. Never put these secrets in frontend code. Without the adapters, LeetCode and GFG links work without verified totals. The GitHub fallback shows recent public events only.

## Smoke test

Use separate test accounts. Confirm a student can remove their own partner listing and cannot see the weekly PDF archive or another student's letter. Register a test offer, compare the same PDF and a different PDF, then withdraw the registration. Review the weekly PDF and verify the Cron job after the following Monday.

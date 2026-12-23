# Career Boost

## Student guide

- **Career Mentor** offers personal coaching, resume writing, interview comparisons, project ideas and English exercises. Configure Ollama in AI Settings on the device you are using. Enter your own facts and review generated text. Name and contact fields are added locally to the resume header. Do not put sensitive details in prompts.
- **Resume writer** offers Coastal, Executive and Classic designs. Basic Latin documents download as searchable PDFs. For other scripts use the print dialog to save a PDF with local fonts. The editable result supports section titles in uppercase.
- **Daily Coding** rotates curated LeetCode and GeeksforGeeks pairs by date, with a topic override. Retry schedules tomorrow, Good doubles your interval and Easy triples it up to 90 days. These are personal ratings, independent of external accounts.
- **Code Lab** supports Python, Java, C and C++ drafts in the current browser tab. Switch files, load a starter, expand the editor or download the current file. Ctrl+Enter runs or submits to the configured Judge0 service. Each language is a separate single-file program. Use Shift+Tab to leave the editor with the keyboard.
- **SQL Playground** runs in a disposable SQLite database containing students, offers and jobs. It never runs user SQL on the production database.
- **Contest certificates** appear under Daily Coding after a server-graded challenge passes all tests within the contest window. The award identifies the challenge, issue date and record ID. It indicates completion, not a tournament win.
- **Learning Passport** includes a PDF download with your recorded activity, skills, application counts and coding certificates.
- **Placement Trends** displays published applications and offers grouped by company and drive deadline year. Average annual offers are hidden from students below three distinct salary recipients per group. The admin panel includes all application statuses and refreshes every 15 seconds while visible. Empty charts mean no matching records.
- **Eligibility** checks run every 15 minutes. Approved students with saved academics receive one inbox alert per matching open drive before they apply. Eligibility depends on branch, graduation year, CGPA and backlogs. Students should verify additional requirements themselves.

## Activation for another Supabase project

After the existing [production setup](PRODUCTION.md), apply [career-boost.sql](supabase/career-boost.sql) as project owner and deploy the notify function from this revision. This migration is already applied to the FDE Mission project.

WhatsApp is optional. In Edge Function Secrets set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_GRAPH_VERSION (a supported version such as v23.0), WHATSAPP_TEMPLATE and optionally WHATSAPP_LANGUAGE (default en_US). Use a Meta-approved, static utility template without placeholders. Its text should tell the recipient to check the placement inbox. Never put keys in the website, GitHub or chat.

Approved students need a verified phone on their Supabase account and must explicitly subscribe in Placement Trends. The site does not change account phone numbers. Verification must predate consent. If a number changes, unsubscribe and subscribe again. Unsubscribing removes the user's outbox entries. No WhatsApp requests are made without the provider settings. The worker claims at most four items per run. Provider acceptance does not establish receipt. Failures are recorded without automatic resending. Check real delivery only with a consenting test account.

Read-only checks for project owners

```sql
select jobname, active, schedule from cron.job where jobname='fde-eligibility';
select last_run,claimed,finalized from public.fde_dispatch_health;
select state,count(*) from public.career_outbox group by state;
```

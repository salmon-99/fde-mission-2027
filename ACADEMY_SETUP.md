# Academy and placement operations

## Update an existing installation

1. Back up Supabase. Check [Launch setup](LAUNCH_SETUP.md) and the prior campus, hiring, student workspace, study collaboration, career release and placement suite migrations. This is an incremental upgrade. Avoid rerunning older migrations over newer versions.
2. Enable **Cron** in Supabase Integrations. Open SQL Editor, paste the entire [academy.sql](supabase/academy.sql) file and run it as the database owner. It updates the exam function, adds policies and schedules one job per minute. If Cron was disabled, enable it and rerun this migration. Verify with the queries below.
3. Reload the student and admin pages. Test with an approved student and a separate administrator. No account is promoted by this update.

```sql
select jobname, schedule, active from cron.job where jobname = 'fde-academy-minute';
select to_regclass('public.edu_courses'), to_regprocedure('public.edu_tick()');
```

## Configure the portal

- Admin → Academic years → create a year. Under Courses, semesters and faculty, select approved students, assign semesters or promote a group. Semester 0 courses are open pre-placement training. Add direct HTTPS video and notes links. Use a file host that permits browser downloads. Archiving closes new enrollments and freezes course and term changes. Existing students can revisit course materials.
- Assign narrowly scoped roles under Academic staff roles. Staff use Academy → Staff Workspace. Course managers can see the approved roster. Attendance measures weekday login days in India, excluding approved absences without login. This measures portal activity only.
- Validate registrations before import. Use the first sheet with email, name, roll, department and batch. Download validation errors and correct them before importing. Keep roll numbers as text.
- Campus Exams supports per-student question order and optional one-mark deductions. Question CSVs support an explanation column. Students can clear answers. Expiry keeps the last server-saved answers even if the browser closes. Review requires publication and the exam end time.
- Scheduled announcements go to approved students in the portal. Goal reminders use India dates. The badge store uses earned points. Public badges require opt-in and a display alias.
- Set registration caps and accepted-offer limits before opening drives. Blank means unlimited. Existing offers are preserved. Check eligibility and venue before allocating slots. Allocation can book multiple applicants and trigger notifications. Use a test drive first.
- Placement Journey supports ratings, internship conversions, alumni job submissions and joining evidence. PDFs use the existing private fde-verification bucket. Administrators review evidence. Career staff can review other career records.
- Drag admin panel headings to save a local order. Resume snapshots, generated cards and document checklists stay in the browser. Avoid saving private data on shared computers.

## Optional integrations

See [local AI setup](LOCAL_AI_SETUP.md) for Ollama. Text PDFs use PDF.js and sampled excerpts, without OCR. Verify generated answers against the source. SQL practice uses SQLite in a separate browser worker, with four graded exercises. Algorithm Lab includes four debugging exercises and a bubble sort visualization. Company practice contests are labeled by the organizer and use the existing contest judge. Check the existing Judge0 configuration. Browser dependencies require CDN access.

For read-only calendar subscriptions, run these commands from the project root with your Supabase project reference.

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy academy-calendar --no-verify-jwt
```

The calendar reader uses a private random link instead of a login. Anyone with the link can see event types and times. Keep service credentials inside the function environment. In Placement Journey, generate the link and subscribe by URL in your calendar app. Revoke the link to block future reads. Calendar providers may retain previously synced events.

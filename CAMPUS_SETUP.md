# Campus placement setup

1. In the existing Supabase project, apply supabase/campus.sql in SQL Editor after admin-dashboard.sql, mentor-tools.sql, placement-drives.sql and placement-plus.sql. Use the current versions of prerequisites already installed. No separate browser keys are required.
2. Admin Dashboard → Departments, batches and approvals. Create a department and batch, then approve students who register through Campus Registration. Import existing Supabase users by .xlsx or .csv with headers email,name,roll,department,batch. Match department and batch exactly. Blank accounts and duplicates stop the whole import. Each import is limited to 500 rows. Use text for roll numbers.
3. Add a recruiter under Company management. Match the company name on a published placement drive. Students register in Campus Registration before the deadline (India time). Approval applies to campus access. Written eligibility is reviewed by the placement office. Publish a shortlist or selection from Drive applicants and shortlisting. Students can respond to a selected offer once.
4. Question bank accepts CSV with headers prompt,a,b,c,d,correct (1–4). Select questions when scheduling. Scheduled exams store a snapshot. All approved drive applicants except those marked Not selected can sit the exam. The QR contains the exam and registration UUIDs. Compare the registration with the applicant list. Campus Exams uses the scheduled time window, one attempt and autosave on each choice. Check for “Answers saved” before leaving. Results may be published after close.
5. Email delivery is optional. Create a verified Resend sender. Deploy from this repository with the Supabase CLI. Put RESEND_API_KEY and CAMPUS_FROM_EMAIL in Supabase Edge Function secrets, never in the browser or in Git. Use the same project as the website. If your project uses asymmetric signing keys, deploy with --no-verify-jwt because the function validates the caller through the authenticated is_fde_admin RPC before reading any application or using admin credentials.

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy campus-mail --no-verify-jwt
```

The function allows the GitHub Pages origin. Admin Dashboard → Placement email → Preview email. Choose an application and review the recipient and message. Sending requires explicit confirmation. The reminder uses the next scheduled exam. Messages are on demand. Identical deliveries use Resend idempotency. Provider acceptance does not confirm inbox delivery.

Analytics count accepted offers and use the current approved cohort roster as the denominator. Grievances are visible to the submitting student and administrators. Changes to campus records are logged in placement_audit. The AI Interview Coach requires the site's existing local Ollama setup.

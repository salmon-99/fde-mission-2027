# Supabase Free Study Materials Setup — FDE Mission 2027

Your GitHub Pages website now has two sidebar pages:
- **Study Materials**: Supabase authenticated private file uploads, previews, downloads and deletion.
- **Free Link Library**: Existing Google Drive / YouTube / GitHub resource-link manager, backed by browser localStorage. No Supabase required for this page.

The Supabase code is installed but **cannot connect until you provide a project URL and public key, and apply the SQL setup**.

## 1. Create a free Supabase project

1. Go to https://supabase.com/dashboard and sign in.
2. Click **New project**. Choose your organization, name it `fde-mission-2027`, choose a secure database password (keep it private), and select an appropriate region.
3. Choose the **Free** plan if offered. Confirm the storage limits and policies in your dashboard; there is no unlimited free storage.

## 2. Copy the browser configuration

Inside Supabase Dashboard:
- Find **Project URL** (a URL such as `https://your-project-ref.supabase.co`).
- Find your **publishable key** (typically starting `sb_publishable_`) or the public legacy `anon` key, under Project Settings / API Keys.

Edit `assets/supabase-config.js` in the GitHub repository and replace the placeholders:

```javascript
window.FDE_SUPABASE = {
  url: "https://YOUR-PROJECT-REF.supabase.co",
  publishableKey: "YOUR_SUPABASE_PUBLISHABLE_KEY"
};
```

The publishable/anon key is designed for frontend use. **Never put a `service_role` key, secret key, database password, or access token in GitHub code or chat.** Database and Storage Row Level Security (RLS) must enforce privacy.

## 3. Create the private database table and bucket

1. Supabase Dashboard → **SQL Editor** → **New query**.
2. Open the repository file [supabase/setup.sql](supabase/setup.sql), copy its entire contents into SQL Editor, and click **Run**.
3. Confirm that **Database → Tables → public.study_materials** exists.
4. Confirm **Storage → Buckets → fde-study-materials** exists, with **Public** disabled.

Run `supabase/setup.sql` only for an initial installation. Then apply `supabase/admin-dashboard.sql` followed by `supabase/study-material-approval.sql` and the remaining feature migrations in their documented order. For an existing approval-enabled database, do not rerun initial setup. `supabase/admin-study-materials.sql` refreshes existing permissions without changing approval or student-sharing rules. Enabled delegated admins can read and delete materials; students can submit their own pending resources and read approved or intentionally shared resources.

If you see an error when running the SQL, do not disable RLS to work around it. Share the exact error (without secrets).

## 4. Enable cross-device progress sync

Open [supabase/readiness-progress.sql](supabase/readiness-progress.sql), copy and run it once in **Supabase Dashboard → SQL Editor**. It creates a per-user progress table with Row Level Security. Track completion, notes, tasks, custom courses, and theme preferences then sync for the signed-in user across devices. Until the SQL is applied, the site keeps working locally and shows **Run progress sync SQL** in the header.

## 5. Browser reminders and PDF export

In a track, open **Pending Tasks** and select **Enable due-date reminders**. The browser asks for notification permission after that click. Reminders appear while the website is open. Use **Export PDF** on the readiness dashboard; the browser print dialog lets you save the report as a PDF.

## 6. Enable login for your personal account

1. Supabase Dashboard → **Authentication → Providers → Email** → enable email/password login.
2. In Authentication URL configuration, add your live site as an allowed redirect:
   `https://salmon-99.github.io/fde-mission-2027/`
3. Visit your live site → **Study Materials** → **Create account**.
4. Register with your own email and password; check your inbox if email confirmation is enabled.
5. **After your account is created**, for a one-person website, disable **Allow new users to sign up** in Supabase Authentication settings. Existing account logins should remain enabled.

Do not share your password with ChatGPT. Authentication is handled entirely by Supabase.

## 7. Test an upload

1. Refresh https://salmon-99.github.io/fde-mission-2027/ and select **Study Materials**.
2. Sign in.
3. Select a PDF/JPG/PNG/WEBP/MP4/WEBM file **under 50 MB**.
4. Enter a title and a subject, then click **Upload to Supabase**.
5. The uploaded file appears in your private list. Try **View**, **Download**, and **Delete**.

The upload button shows a busy state; Supabase's standard JavaScript upload API used here does **not** expose true upload percentage tracking. Files are private and preview URLs expire after approximately 90 seconds.

## 8. Important limits and behavior

- Free storage is **not unlimited**. Check current file storage, bandwidth, project inactivity policies and file limits in your Supabase dashboard.
- This implementation imposes a 50 MB per-file cap.
- Large videos can exhaust storage and bandwidth quickly. Use YouTube on the **Free Link Library** page for large lessons.
- Private Storage signed URLs are valid temporarily; anyone with a signed URL can access a file until that URL expires.
- Dashboard progress stays in local browser storage and syncs across signed-in devices after you apply `supabase/readiness-progress.sql`; the Free Link Library remains browser-stored.
- You can publish the same static website on GitHub Pages and/or Firebase Hosting; your Supabase backend works with either once authentication redirect URLs are configured.

## 9. Troubleshooting

| Symptom | Check |
| --- | --- |
| “Connect your Supabase project” | Set project URL and public key in `assets/supabase-config.js`. |
| Authentication fails | Email provider settings, email verification, correct project URL/key. |
| Signup succeeds but sign-in fails | Confirm email first if required. |
| No such table / REST 404 | Run `supabase/setup.sql` in the correct project. |
| Row-level security error | Confirm SQL policies and that you're signed in. |
| Bucket not found | Run SQL; check Storage → Buckets. |
| Upload size or MIME error | PDF/JPG/PNG/WEBP/MP4/WEBM under 50 MB. |
| Free plan limit reached | Check Supabase project billing/usage; reduce large files. |
| Website old version | Confirm latest GitHub Actions job succeeded and hard-refresh. |

## Architecture

Browser hosted on GitHub Pages → Supabase Auth → private Storage bucket + PostgreSQL table (RLS enabled).

No custom Node.js or Spring Boot server is needed. Apply `supabase/readiness-progress.sql` once to enable cross-device progress sync; all other features continue to work locally without that migration.


## 10. New study features

- The **AI Quiz Generator** uses Ollama at `127.0.0.1:11434` on the computer running the browser. Install/start Ollama and download a model as described in [LOCAL_AI_SETUP.md](LOCAL_AI_SETUP.md). AI quiz generation is unavailable until Ollama is running.
- The **Study Streak Calendar** reads completed study activity from the website's progress data.
- **Interview voice input** is optional and browser-dependent. The browser speech service may process microphone audio. Only the resulting transcript is saved by this feature, in local browser storage.
- **Application follow-up reminders** require clicking the opt-in button on the Applications page and granting notification permission. Checks run only while the website is open; this is not a background email or phone reminder service.
- In **Settings**, export a JSON progress backup or restore one. Restore replaces the progress in the current browser, so export first if you need a copy of its current state.

Generated quiz attempts are included in cross-device progress sync after applying `supabase/readiness-progress.sql`. Application records, resume text and interview transcripts stay local to the browser.


## 11. Admin dashboard, progress, alerts and announcements

1. Sign in with `salmonpamidi57@gmail.com`. The admin link appears in the header.
2. Open [supabase/admin-dashboard.sql](supabase/admin-dashboard.sql), copy the entire latest file, and run it in Supabase Dashboard → SQL Editor. It is safe to re-run after future updates.
3. The dashboard shows account totals/status, synced checklist completion, per-user progress trends, sign-ins/account-growth charts, inactive users, and overdue daily checklist items.
4. Search users and filter by role, access, or invitation status. Invitation expiry is estimated as 7 days after an invite. Search/filter activity and use **Load older activity** to page through history. Export activity/progress as CSV; **Print / Save PDF** opens the print dialog.
5. Publish announcements for signed-in users and see reader counts. Each user can mark an announcement as read.
6. Security alerts flag rapid successful sign-in bursts and unusually high tracked action counts. Failed password attempts require trusted server-side auth logs and are not inferred from browser reports.

The user-facing dashboard recommends the next unfinished DSA/syllabus topic from that user’s own checklist. Daily progress snapshots record completion counts only and begin after the latest SQL is applied and progress sync runs. The progress overview does not display personal notes. Activity records page visits, button/link clicks, form submissions, setting changes and selections, but not typed field values, passwords, notes or form contents. Disabled website access does not delete the person’s Supabase Auth credential.
## 12. Add users from the admin page

The **Add a user** form sends an email invitation. The browser never receives the Supabase service-role key. Deploy the protected Edge Function once from a terminal with the Supabase CLI:

```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy admin-create-user
```

Find `YOUR_PROJECT_REF` in the Supabase project dashboard URL. The function uses Supabase's built-in server environment variables and checks the signed-in caller's Admin role before inviting anyone.

In Supabase Dashboard → **Authentication → URL Configuration**, allow this redirect URL:
`https://salmon-99.github.io/fde-mission-2027/`

Configure Supabase email delivery so invited users can receive the invite and set their password. Do not put a service-role key in `assets/supabase-config.js`, GitHub, or browser code. The function source is [supabase/functions/admin-create-user/index.ts](supabase/functions/admin-create-user/index.ts).


### Course-resource synchronization
Choose the exact course and resource type in Study Materials. Roadmap, Channels, Notebooks, PDFs, Videos, Links, and Instagram are read from the same resource table in Courses. Add a link privately or choose to share it with signed-in students. File uploads appear in the corresponding course tab. On an existing project which does not yet accept Roadmap links, apply only `supabase/roadmap-course-resources.sql`; it widens the allowed category without changing visibility rules or data.

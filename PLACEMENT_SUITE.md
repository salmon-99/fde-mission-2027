# Placement suite setup

## Enable the release

Use the existing Supabase project. Back it up before applying the migration. This update builds on [Career release](CAREER_RELEASE.md), [Hiring](HIRING_SETUP.md), [Campus](CAMPUS_SETUP.md) and [Interview Experiences](supabase/interview-experiences.sql). If they are already installed, run only [placement-suite.sql](supabase/placement-suite.sql) in the Supabase SQL Editor as the project database owner. The script runs in one transaction. It requires Supabase Auth, Storage and the previous role, activity, audit, notification and hiring tables. Confirm the fde-marks bucket is private and no pre-existing broad Storage policy grants access across accounts. Reload the portal after installation.

## Students

- **AI Interview Room** provides local video recording, optional dictation, transcript review, HR and technical rounds, personalized practice questions, a daily plan and a resume comparison. Start the existing local Ollama model. Allow camera and microphone access for recording. Video stays in the browser and disappears on navigation. Recording stops after five minutes. Browser dictation may use a third-party speech service. Enter a transcript manually if preferred. The model analyzes text, not facial expressions, emotion or identity. Speaking pace uses transcript length and recording duration. Check AI feedback before using it.
- **Learning Passport** includes a printable placement record, self-assessed skills, an activity heatmap, milestones, private semester PDFs up to 5 MB, saved question sets, certificates and joining instructions. The heatmap counts recorded portal actions by India date, not hours worked. Use Dashboard → Customize dashboard to reorder widgets and add shortcuts.
- **Campus Community** includes official updates, study groups, discussions and helpful votes and comments on published interview experiences. Keep contact details and confidential interview material out of public comments.
- **Alumni Sessions** lists upcoming appointments with one attendee per slot. Admins select alumni hosts from existing accounts. The host uses the same page to share meeting details with a booked student. Times display in the device's local timezone.
- **Support Tickets** routes private issues to admins. **Session Manager** lists your Supabase sessions and recognized browsers. It supports signing out all other sessions. Existing access tokens may continue until expiry.

## Company and recruiter workflow

1. Sign in at recruiter.html using an existing verified account. Open Company registration and job postings. Submit a company name, HTTPS website and business contact details. Each registration belongs to the submitting account.
2. An admin independently verifies the company and the submitter's authority before approving in Company verification. A verified representative can publish and close their own drives. Revoking approval unpublishes linked jobs and removes the owner's assigned drive access. Other separately assigned staff retain their permissions.
3. Refresh after posting. Under candidate comparison, compare approved applicants within one drive and enter reviewer scorecards from 1 to 5. Interview scores are internal to assigned staff. Existing selection controls remain with the placement office.
4. Select eligible recipients, enter terms and a signatory and generate a combined print preview. No letters are automatically signed, uploaded or sent. Handle the combined PDF as confidential. Split into individual letters before uploading to the existing private offer workflow. After acceptance, record a joining date and onboarding status. Students see these in Learning Passport.

## Administration

- Placement statistics and annual reports use the drive deadline year. Placed counts unique students with accepted offers in each group. Pay statistics use accepted annual INR offers. Realtime uses an admin-only timestamp to signal changes and a 30-second fallback while the panel is open. Use print for PDF and the download button for XLSX. Excel export loads SheetJS from its CDN.
- Feature controls show or hide optional student pages after refresh. Database access remains governed by RLS. The default browser idle timeout is 60 minutes, configurable from 5 to 480 minutes. A warning appears before local sign-out. Use a timeout longer than scheduled exams. Browser activity is shared across tabs on this origin. This is a browser convenience control, not a server-side expiry guarantee.
- A newly recognized browser generates an in-app inbox notification after sign-in. Recognition uses a random ID in local storage. Private browsing, clearing storage and switching profiles can trigger another alert. This does not identify physical hardware.
- Inactivity reminders require explicit confirmation. They appear in the inbox of eligible approved students after 14 days without a login or recorded interaction, at most once per seven days. No external email is sent.
- Service monitoring checks Auth, database access, Storage and reporting while open. The existing System health panel lists storage usage and recent browser errors. Review the audit log, publish news, moderate comments, schedule alumni sessions and respond to support tickets in the other admin panels.

## Acceptance checks

Use separate test accounts and synthetic records. Confirm unverified companies cannot post and unrelated recruiters cannot see scorecards. Confirm students cannot retrieve other users' marksheets or tickets. Test concurrent booking and cancellation, staff revocation, private meeting details, voting, report exports and idle sign-out. Check the new-device inbox in a separate browser profile. Review real browser permissions, database configuration and file policies before entering sensitive student data.

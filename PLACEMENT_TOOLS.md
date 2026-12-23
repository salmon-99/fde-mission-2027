# Placement tools

Open the student sidebar and choose **Placement tools**.

- **Placement Roadmap** provides a checklist, baseline and latest skill scores, local AI coaching and links to existing practice tools. Voice Interview offers HR and technical questions, typed or spoken answers and spoken reviews where supported. AI Doubt Solver retains the last four exchanges as context until cleared or the page is closed. Interview Questions generates practice questions from company, role and résumé details.
- **AI Resume Studio** provides Classic, Coastal and Executive PDFs. Review AI drafts for accuracy. Save creates a separate private account version. Loading a copy fills the editor. Document Vault stores PDF and image files separately.
- **Opportunity Finder** lists published drives and optional external Arbeitnow listings. Only campus roles have a countdown, using end of day IST. Skill match measures listed skills found in role and requirement text. It is not an eligibility or selection score. Search the interview library by company below the feed.
- **Study Challenges** uses existing Study Groups and a 150-minute weekly target. Members see participating nicknames and synced weekly minutes. Joining includes earlier synced sessions for the same week. Leave the challenge or group to withdraw. The attendance calendar shows login days and separately displays focus minutes from the latest 1,000 sessions and earlier device history.
- **Digital Certificates** opens a printable QR certificate for an earned practice contest credential. Anyone with the verification link can see the recipient, contest and issue date.

## Admin

Department rankings use weekly practice snapshots. Suspicious activity alerts show risk-flagged sign-ins for review. Bulk student management updates up to 100 selected pending registrations after confirmation. Existing Excel/CSV tools remain under Departments, batches and approvals.

Monthly placement reports use registration month, aggregated by department. Cron snapshots the previous month at 07:00 IST on day one. The initial migration also captures the last closed month. Outcomes reflect the snapshot time. Use the panel to export a PDF.

Scheduled maintenance shows a student banner in the final 24 hours and pauses the interface during the window. Admins can separately schedule an advance announcement after saving a window and refreshing. Later window changes do not change queued notices. This is a UI pause and does not lock database APIs.

## Installation

Apply supabase/pathways.sql after the existing campus, study groups, study focus and admin modules, with Supabase Cron enabled. Run node tests/pathways.mjs with Node 24. AI generation uses the existing local Ollama configuration. Voice input may use your browser's speech recognition service.

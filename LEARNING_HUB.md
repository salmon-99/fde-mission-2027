# Learning Hub

Open Learning Hub from the dashboard or press Ctrl+K (Command+K on Mac) and enter the page name. Pin favorite tools inside Learning Hub. Customize dashboard moves and hides widgets. Appearance offers light and dark themes, four accent colors, fonts and text sizes. The desktop sidebar remembers its collapsed state. Escape closes the mobile menu.

## Setup

This release uses existing database permissions. No new SQL is required on an up-to-date [Workshop installation](WORKSHOP.md). Complete earlier migrations if missing. Check that Supabase Cron runs fde-academy-minute for reminder and announcement delivery. Use the existing [Ollama setup](LOCAL_AI_SETUP.md) for generation. External services require network access.

## Learning

- Adaptive Practice generates five multiple-choice questions per exam. Each topic begins at Foundation. Scores of 80% or higher advance one level. Below 60% moves down one level. Previous missed questions and recent coding mistakes inform the prompt. Verify model answers independently.
- Resume comparison needs an authorized, anonymized shortlisted sample you supply. Remove identifiers and confidential material. Confidence coaching reviews written answers. The project explanation and mind map tools use your supplied context.
- Code Insights replays submitted source versions in order, using contests from the latest 200 submissions. Language comparisons reflect pass rates on those attempts. The quality score uses five style checks. It cannot prove correctness. The GitHub check examines metadata and root files of a public repository. No GitHub credentials are required.
- Schema Designer exports PostgreSQL table and foreign key statements for review. It never executes SQL on the portal database.
- Progress Calendar counts local activity, Pomodoro minutes, daily challenges, study sessions and mock exams. Personal goal badges stay separate from verified certificates. Recommendations use weak mock results and recent coding practice.
- PDF Notebook opens selectable text from PDFs up to 20 MB. Highlights are anchored to extracted text. Reopen the identical file to see annotations. Scanned images need OCR first. The PDF stays on the device. Export notes before clearing browser storage.

Exam history (latest 50), annotations, schema drafts, personal badges, pinned tools and coding notes are stored by account on this browser. Avoid saving sensitive material on a shared browser.

## Placement Insights

Load your profile, choose a drive and review the draft. Copy it into the employer's form yourself. The tracker button records an already submitted application. The portal never sends a draft to an employer. Expiry reminders use existing study tasks and the in-app inbox. Only enter a document label and date. Choose 7, 14, 30 or 60 days in advance. Past reminder dates become today in India.

Stipend comparisons deduct monthly expenses. Recruitment trends count drive applications by company and deadline year. My interview rounds shows recorded outcomes. Private interviewer ratings remain restricted to authorized staff.

## Administration

- Support indicators identify approved students with at least 14 days of inactivity according to the existing admin report, or an average below 50% over at least two submitted published exams. Check context and offer support. These indicators cannot change access, eligibility, or selection.
- Custom reports include branch and batch statistics, faculty course progress, individual video positions and round ratings. Selection and acceptance count unique approved students. Use column checkboxes and filters before CSV export. Protect files with student information.
- Bulk announcements schedule up to 20 future messages per batch for all approved students. Review or cancel pending notices under Scheduled announcements.
- Admin login devices and sessions shows your own recent login signals and sessions. Signing out other sessions invalidates their refresh tokens. Access tokens may last until expiry.
- System health monitoring checks session, database, storage and reporting latency every minute while the panel is open and visible. System health also shows storage usage and recent browser errors.

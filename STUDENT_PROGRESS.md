# Student progress and admin checks

Open **My progress** in the student sidebar.

- **AI Placement Prediction** shows the existing practice score. Once a quiz and timed mock are recorded, Generate AI forecast sends numeric practice results to the configured local Ollama model. The forecast is coaching advice. It has no effect on placement eligibility.
- **Daily Planner** builds a checklist when first opened each day. Choose a duration and rebuild after your schedule changes. A completed checklist item does not submit an exam, mark an agenda item complete or record study minutes.
- **Performance Comparison** compares the past 7 or 30 days including today against the preceding equal period. Monthly Comparison remains available for calendar months.

Open the notification bell for **Priority reminders**. This includes overdue work, the next seven days and remaining tasks from today's generated plan. Hide today applies only to untimed reminders. Refresh the page to check for changes. The bell count tracks unread broadcasts and announcements.

Administrators can open **System health** to check the database and storage RPC, authentication, announcements and error log APIs. The panel refreshes every minute while open in the foreground. Response times include browser network latency. Recent error counts use the latest 100 browser error records. External provider delivery is outside these checks.

No new database migration is needed on a site with My Agenda, Study time and the existing admin dashboard installed. Run node tests/next-study.mjs using Node 24.

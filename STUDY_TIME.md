# Study time

Students can find these pages under Study time or by searching the sidebar. Existing Pomodoro Timer shortcuts open Study Timer.

- **Study Timer** accepts a topic and 1–180 minutes. Pause and resume on the same browser. A completed focus interval counts once, even if you reopen the page later. Breaks and discarded intervals do not count.
- **Weekly Goals** saves targets for minutes, sessions and study days for this week or next. Each week begins on Monday. The initial suggestions are 150 minutes, 6 sessions and 5 days.
- **Study Reports** compares each week with the previous week. Choose a day for details or download the PDF. For some scripts the browser opens a print view where you can choose Save as PDF.

The completion date follows the device's local calendar. The active timer, pending uploads and older Pomodoro minutes stay in this browser, scoped to your account. Completed sessions sync to Supabase and retry when you reconnect or revisit the tools. Reopen the report to see new uploads from other devices. Avoid clearing site data with pending uploads. The older activity calendar remains device-specific.

## Deployment and tests

Apply supabase/study-focus.sql after installing public.fde_session_ready(). The two tables require an authenticated, ready session and restrict access to the student's own records. Study time is self-reported and should not be used for verified attendance.

Run node tests/focus.mjs with Node 24 from the repository root.

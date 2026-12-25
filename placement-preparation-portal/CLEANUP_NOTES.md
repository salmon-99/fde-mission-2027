# Cleanup notes

## Removed
- Disconnected student menu placeholders: Problem Solver, Mock Tests, Resume Builder, Leaderboard, AI Interview, Experiences, Mentors, and Doc Vault.
- The AI Analyzer screen and route. It used sample/local progress values and fixed recommendations rather than a connected AI service.
- Dashboard buttons/cards that had no navigation or action: View All Drives, Practice AI Interview, Timed Practice, ATS Resume, and XP Leaderboard.
- Notification controls that did not open or display notifications.
- The broken Admin > Students menu link (there is no matching page/route).

## Kept and exposed
- Working student modules: Dashboard, Courses, Placement Drives, Roadmaps, Calendar, Videos, and Attendance.
- Working admin modules: Dashboard, Attendance, Courses, Placement Drives, and Videos.
- Student sign-out now clears the local session and returns to the login page.

No backend controllers, services, database entities, or APIs were removed.

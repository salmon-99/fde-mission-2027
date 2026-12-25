# Cleanup notes

## Removed from the student experience
- Disconnected student menu placeholders: Problem Solver, Mock Tests, Resume Builder, Leaderboard, AI Interview, Experiences, Mentors, and Doc Vault.
- The AI Analyzer screen and route, which used sample/local progress values and fixed recommendations rather than a connected AI service.
- Dashboard demo widgets for problem of the day, XP, coding streak heatmap, and demo drive spotlight.
- Dashboard buttons/cards that had no navigation or action.
- Notification controls that did not open or display notifications.
- The broken Admin > Students menu link (there is no matching page/route).

## Retained
- Working student modules: Dashboard, Courses, Placement Drives, Roadmaps, Calendar, Videos, and Attendance.
- Working admin modules: Dashboard, Attendance, Courses, Placement Drives, and Videos.
- Student and admin sign-out flows.
- Existing backend controllers, services, database entities, and APIs.

## Correctness fixes
- The student dashboard now links directly to retained modules instead of displaying fabricated progress figures.
- The Attendance page no longer renders a nested StudentLayout inside the router-provided StudentLayout.

## Verification limitation
The frontend dependency installation and full production build have not been run in this environment. Run `npm install` followed by `npm run build` in `frontend/`, and run `mvn test` after configuring the database services, before deploying.
# Cleanup notes

## Removed from the student experience

- Disconnected menu placeholders: Problem Solver, Mock Tests, Resume Builder, Leaderboard, AI Interview, Experiences, Mentors, and Doc Vault.
- The AI Analyzer screen and route, which used sample/local progress values and fixed recommendations instead of a connected AI service.
- Dashboard demo widgets for problem of the day, XP, coding streak, activity heatmap, and demo drive spotlight.
- Dashboard buttons/cards that had no working navigation or action.
- Notification controls that did not open or display notifications.
- The broken Admin > Students menu link (there is no matching page/route).
- Course completion filters and percentages because the backend course records do not store per-student lesson completion.

## Retained student modules

- Dashboard with links to retained modules
- Courses (real published course title, category, description, level, instructor)
- Placement Drives
- Roadmap (standard preparation milestones returned by the backend)
- Calendar
- Video Lessons
- Attendance history and CSV export

## Retained administrator modules

- Dashboard with links to the working administration pages
- Attendance recording
- Course management
- Placement drive management
- Video lesson management

## Backend connections and fixes

- Student and admin placement-drive APIs now use MongoDB-backed drive records.
- Student attendance now reads the actual API response fields and supports date-range filters.
- Login no longer calls the nonexistent attendance check-in endpoint.
- Roadmap returns a defined set of preparation milestones instead of an empty list.
- Admin setup supports optional environment-based bootstrap; no default admin credentials are committed.
- The Attendance page no longer renders a duplicate StudentLayout inside the router-provided StudentLayout.

## Verification limitation

The full frontend production build and Maven backend build have not been run in this environment. The available environment has Node.js 22 and Java 21, while this project specifies Java 25; Maven is not installed. Run `npm install`, `npm run lint`, and `npm run build` inside `frontend/`, then run `mvn test` from the project root with the required database services configured before deployment.
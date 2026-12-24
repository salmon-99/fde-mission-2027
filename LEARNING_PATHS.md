# Course practice and administration

Sign in and open Courses. Weekly assessment offers five practice questions per week starting Monday in India. Practice scores, question drafts and project checklists are kept on this device per account. Clear browser storage to remove them. Course XP uses server records. The placement passport is a personal PDF summary. Verified certificates remain separate.

Open a course and expand Reference notes and downloads for the offline HTML pack. Save it on a private device and open it in a browser. Each coding exercise has an Open playground button. Choose a runtime suitable for the snippet. Some snippets require a full framework or dependencies and open as a notebook. Use the project lab for a Spring Boot starter. The browser simulates GET and POST. Run the downloaded code locally on JDK 17 and Maven. Git and full-stack checklists are self-assessed.

The PostgreSQL worker loads PGlite from jsDelivr and keeps a temporary database isolated from the production database. React uses pinned React 18 and Babel scripts in a sandboxed frame. Use trusted, resource-bounded snippets. Java and Python runs send code to the existing judge. The AI tools need the configured local Ollama service. Do not include credentials or sensitive information. AI Study Room handles text PDFs.

## Administrators

Open course management to set a prerequisite, require approval or cap new final exam starts per week. Defaults preserve open enrollment. These rules gate new enrollment and exams. They leave study previews and existing enrollments available. Maintain an active prerequisite or clear it before archiving a course.

Activity counts include playback writes and enrollment or assessment updates. They do not measure minutes. Reports cover the preceding Monday through Sunday and run Mondays at 06:05 IST. Create a snapshot before significant edits. Restoration saves a safety copy and checks the current version. Backups include course definitions, final questions and media references. Retain media objects separately. Restoring leaves progress and access rules unchanged.

## Deployment

Apply supabase/learning-paths.sql once after course-learning.sql and course-plus.sql, with pg_cron enabled. Deploy the matching frontend. Refresh older clients to use the enrollment RPC. To run the isolated DB regression from the repository root install @electric-sql/pglite@0.6.4 and run node tools/test-learning-paths.mjs.

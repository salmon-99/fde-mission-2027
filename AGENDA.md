# My Agenda

Open **Career Boost → My Agenda** on the student dashboard. The agenda uses the existing account, goals, reviews, drive matches, exams, applications, interview slots and offer records. No additional migration is needed.

- Choose Today, Overdue or Next 7 days to see that period. The summary buttons reset category and search. Next 7 days includes today.
- Add a study goal or mark one complete. These updates are also visible in Goals and Rewards.
- Use Daily Coding to reschedule DSA reviews. Follow the event buttons to register, respond to a placement offer or open the examination page.
- Booked interviews use 30-minute estimates because only a start time is stored. Confirm the actual duration before changing another appointment. Overlapping interviews and exams are flagged even if a filter hides one of them.
- Export visible events downloads an ICS snapshot for a calendar app. Timed appointments use UTC and display in your local time. Goals and drive deadlines are all-day entries. Offer response deadlines use one-minute calendar entries. Keep this download private. It may include interview locations and personal study notes. Re-export after schedule changes.
- If a source fails, the status names it. Refresh to retry. Results refresh once a minute when the page is visible and focus is outside the agenda.

**Account and Alerts → Service checklist** shows provider settings and device registration. Test the local model using AI Settings. Check WhatsApp consent in Placement Trends. An enabled provider does not prove delivery.

Run the date, overlap and export tests using Node.js 22.13 or later from the repository root.

```sh
node tests/agenda.mjs
```

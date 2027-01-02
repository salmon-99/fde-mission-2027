# FDE Mission 2027

A 150-day Forward Deployed Engineer study portal covering Java, DSA, Spring Boot, AI/ML, LLMs, RAG, agents, system design and career preparation.

## Features
- 150-day study timetable and milestone tracking
- Complete technical syllabus and DSA practice tracker
- Two priority resume projects and 20 reference project ideas
- System Design, Courses and curated Learning Links
- Course study notes: 15 PDFs embedded in `index.html` for offline download
- Editable courses/tracks, adaptive readiness recommendations, mock analytics and spaced revision
- Weekly study calendar, application pipeline and local resume checklist
- Interview practice with optional local Ollama feedback
- Theme switch, print-to-PDF progress export and browser reminders

## Run locally
Open `index.html` in a browser, or run:

```sh
python -m http.server 8000
```

Then open http://localhost:8000.

## Deploy
- **GitHub Pages:** Repository Settings → Pages → Build and deployment → Deploy from a branch → `main` → `/(root)`.
- **Netlify:** Import this repository, build command blank, publish directory `.`.
- **Render:** New → Static Site → connect repository → build command `echo ready` → publish directory `.`.

No environment variables are required.

## Data and privacy
Progress saves in browser localStorage. After applying `supabase/readiness-progress.sql`, signed-in users can sync progress across devices using an RLS-protected Supabase table. Browser notifications require permission and only appear while the site is open. This is a static study portal.

## Note
Course PDFs are embedded in the HTML and generated as downloads when clicked, so no separate PDF files are required for basic functionality.

## Study Materials — Free hybrid library (current)

The website's **Study Materials** page uses Google Drive links for PDFs, YouTube embeds for videos, and GitHub raw links for images. It includes categories, subjects, search, preview, editable notes and JSON import/export.

No Firebase configuration, cloud storage backend, login, or storage billing is required for this page. The original files remain hosted at their respective services.

**Important:** Resource links and notes are saved to your current browser's localStorage only. They are not synchronized across devices. Use **Export JSON** and **Import JSON** to back up or transfer your links.

See [HYBRID_LIBRARY_GUIDE.md](HYBRID_LIBRARY_GUIDE.md) for setup and privacy instructions.

The older `firebase/` rules and `assets/materials.js` remain for reference but are not active in the current website.

## Private Study Materials — Supabase integration

The **Study Materials** page now supports private Supabase email/password login and direct PDF/image/video uploads, previews, downloads, deletion, and subject/search filters. The **Free Link Library** continues to provide Google Drive/YouTube/GitHub links without cloud configuration.

Supabase must be configured before uploads function. Follow [SUPABASE_SETUP.md](SUPABASE_SETUP.md): create a free Supabase project; fill the public URL/key in `assets/supabase-config.js`; run `supabase/setup.sql` in its SQL Editor; and create your own login account. Never commit service role keys or passwords. Free-plan limits apply.

## Local AI Assistant (Ollama)

The **Local AI Assistant** page connects directly from the browser to Ollama running on the user's PC at `127.0.0.1:11434`. It supports model selection, FDE practice prompts, a local chat interface, optional browser-only chat history and stopping requests. No cloud AI API key is required. The AI works only when the computer running Ollama is switched on and the website is opened on that same computer, subject to browser localhost/CORS permissions.

See [LOCAL_AI_SETUP.md](LOCAL_AI_SETUP.md) for Windows installation, model download, allowed-origin configuration and security notes. The assistant does not automatically access private Supabase materials.

## Full-site Supabase login (current)

All website pages now display a Supabase email/password login gate before the normal navigation is visible, including Dashboard, Roadmap, DSA Tracker, Courses, Study Materials, Free Link Library, and Local AI Assistant. The login restores the saved Supabase browser session, supports password reset, and adds a **Sign out** button. No public sign-up option appears on this page. Create the initial administrator account in Supabase Authentication → Users, then use the protected Admin dashboard invitation flow for additional accounts. Disable public sign-ups in Supabase Authentication settings.

The browser config is set in `assets/supabase-config.js`. Confirm Email authentication is enabled, and add the website's exact URL to Supabase Authentication → URL Configuration allowed redirects.

**Security limitation:** GitHub Pages is static public hosting. This is a client-side login gate that restricts the rendered interface, **not** a server-side access barrier to GitHub Pages HTML/JS, bundled PDFs or other public repository files. Don't put confidential content in the static website source. Supabase database/files must use RLS/private Storage policies for actual security.

Planner, roadmap, readiness, course notes, calendar items and revision schedules sync across devices after you run `supabase/readiness-progress.sql` in the Supabase SQL Editor. Without the migration, those features stay local to the browser. Application details, resume text and interview answers stay in the current browser. Local AI interview feedback requires Ollama running on your PC; a built-in checklist is available without Ollama.


## New study features

- **AI Quiz Generator:** Creates multiple-choice quizzes from selected subjects using local Ollama. Ollama must be running on the same computer; no hosted AI key is needed.
- **Study Streak Calendar:** Shows completed study days and the current/longest streak from your tracked activity.
- **Interview voice input:** Use Start Listening in interview practice when your browser supports speech recognition. The browser's speech service may process microphone audio; the transcript is saved in this browser only.
- **Application follow-up reminders:** Opt in from the Applications page. Notifications require browser permission and are checked only while the website remains open.
- **Progress backup and restore:** Use Settings to download a JSON backup or restore one. Restore replaces the progress currently saved in this browser.

Generated quiz attempts sync across devices after applying `supabase/readiness-progress.sql`. Application details, resume text and interview transcripts remain in browser storage.


## Admin dashboard

The administrator account `salmonpamidi57@gmail.com` sees the **Admin dashboard** link after sign-in. It includes user totals/status, inactive accounts, overdue daily checklist items, per-user progress trends, account-growth/sign-in charts, user/activity filters and pagination, CSV/print reports, role/access controls, security alerts and announcement read counts. Students see a next-topic recommendation based on their own checklist. Apply [supabase/admin-dashboard.sql](supabase/admin-dashboard.sql) first, then [supabase/admin-study-materials.sql](supabase/admin-study-materials.sql), in Supabase SQL Editor. The second migration aligns study-material and Storage access with enabled delegated admin roles. Activity includes sign-ins/outs, page views, clicks, form submissions, setting changes and selections; it stores action/page labels only, not typed values. Alerts flag rapid successful sign-ins/action bursts. User invitations use a separately deployed protected Edge Function.


The Admin dashboard also has an **Add a user** invitation form. Deploy `supabase/functions/admin-create-user/index.ts` as a Supabase Edge Function with the Supabase CLI; it uses a server-side service-role key and verifies admin permissions. See [SUPABASE_SETUP.md](SUPABASE_SETUP.md#12-add-users-from-the-admin-page).
# FDE Mission 2027

A 150-day Forward Deployed Engineer study portal covering Java, DSA, Spring Boot, AI/ML, LLMs, RAG, agents, system design and career preparation.

## Features
- 150-day study timetable and milestone tracking
- Complete technical syllabus and DSA practice tracker
- Two priority resume projects and 20 reference project ideas
- System Design, Courses and curated Learning Links
- Course study notes: 15 PDFs embedded in `index.html` for offline download
- Local browser progress saving; no account, database or server needed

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
Progress is kept in your current browser's localStorage and is not synchronized between devices. Export progress before changing browsers or sites. This is a static study portal, not a backend application.

## Note
Course PDFs are embedded in the HTML and generated as downloads when clicked, so no separate PDF files are required for basic functionality.

## Study Materials (Firebase)

The **Study Materials** page supports authenticated PDF, image and video uploads to Firebase Cloud Storage, with per-account file metadata in Firestore.

**Setup required before uploading:** Follow [FIREBASE_SETUP.md](FIREBASE_SETUP.md). Configure the public Firebase Web App settings in `assets/firebase-config.js`, enable Email/Password Authentication, create Firestore and Storage, and publish `firebase/firestore.rules` and `firebase/storage.rules`.

Uploads remain disabled until configured. Storage may require the Blaze billing plan. Authentication and user-specific Storage/Firestore rules keep each user’s ordinary files private; generated download URLs should not be shared.

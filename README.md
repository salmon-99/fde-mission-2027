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

## Study Materials — Free hybrid library (current)

The website's **Study Materials** page uses Google Drive links for PDFs, YouTube embeds for videos, and GitHub raw links for images. It includes categories, subjects, search, preview, editable notes and JSON import/export.

No Firebase configuration, cloud storage backend, login, or storage billing is required for this page. The original files remain hosted at their respective services.

**Important:** Resource links and notes are saved to your current browser's localStorage only. They are not synchronized across devices. Use **Export JSON** and **Import JSON** to back up or transfer your links.

See [HYBRID_LIBRARY_GUIDE.md](HYBRID_LIBRARY_GUIDE.md) for setup and privacy instructions.

The older `firebase/` rules and `assets/materials.js` remain for reference but are not active in the current website.

# FDE Mission 2027 — Free Hybrid Study Materials Library

This library uses **Google Drive, YouTube and GitHub** as the original hosts for learning resources. **No Firebase storage or paid cloud account is required** for this feature.

## How to add PDF notes using Google Drive

1. Upload your PDF to Google Drive.
2. Right-click the PDF → **Share** → **Copy link**.
3. If the resource should be accessible to visitors, set **General access → Anyone with the link → Viewer**. This makes the document accessible to anyone with the URL. Do not do this for personal or confidential files.
4. Open the live website → **Study Materials**.
5. Choose **PDF**, enter a title and subject, then paste the Drive link, for example `https://drive.google.com/file/d/FILE_ID/view`.
6. Click **Add to library**. **Preview** attempts to embed the PDF; **Open original** opens Google Drive. Drive may block embedding due to sign-in or browser settings.

## How to add YouTube tutorial videos

1. On YouTube, open a lesson and click **Share → Copy link**.
2. On the website, choose **Video**, paste the YouTube video or Shorts URL, and choose the subject.
3. Click **Add to library**.
4. **Preview** plays the video in an embedded YouTube player; **Open original** opens YouTube.
5. YouTube may show ads or disallow embedding for specific videos, and availability is controlled by the uploader. The website does not host the actual video.

## How to add images using GitHub

1. Upload an image to a **public** GitHub repository, e.g. `assets/architecture.png`.
2. Navigate to the image file and click **Raw** to copy its URL.
3. In **Study Materials**, choose **Image** and paste the raw GitHub-hosted image URL.
4. Use **Preview** to see the image in the dashboard. Both `raw.githubusercontent.com` links and GitHub file `blob` links are supported.
5. Images in a public GitHub repository are publicly accessible; do not upload sensitive screenshots or private diagrams.

## Categories, search and notes

- Categories: **PDF**, **Video**, **Image**.
- Subjects include Java, DSA, Spring Boot, Python, AI/ML, LLMs, RAG, Agentic AI, System Design, Cloud/DevOps, Projects and Other.
- Search by title, topic, subject and notes; filter by category; sort by title or recent date.
- Each resource has title, subject, optional tag, notes, and original URL.
- Edit and remove links without deleting the files from their original hosting services.

## Very important: Where your resource list is saved

The website stores only saved **resource links and notes** in the browser's `localStorage` key `fde_hybrid_library_v1`. Your files remain on their external hosts.

- The library is **not automatically synchronized** to other devices, browsers or private windows.
- Click **Export JSON** to download a backup, then **Import JSON** on another device.
- Clearing browser site data removes the local list unless you have exported a backup.
- A JSON backup may include your resource URLs and notes. Share it carefully.

## Does this provide free unlimited storage?

No. The website does not allocate cloud storage. Google Drive, YouTube and GitHub have their own storage, upload, transfer, account, visibility and content restrictions, which can change. This approach helps avoid paying for a dedicated file storage backend.

## Deployment

The repository uses GitHub Pages with GitHub Actions. Updates to the `main` branch automatically trigger the deployment workflow:

https://github.com/salmon-99/fde-mission-2027/actions

Your website address:

https://salmon-99.github.io/fde-mission-2027/

## Existing Firebase files

The earlier Firebase upload dashboard files remain in the repository as an **optional implementation reference**, but Firebase is **not loaded or required** by the currently active Study Materials page. Do not enable Firebase billing unless you deliberately choose to use it.

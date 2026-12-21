# Study Materials — Firebase setup

This GitHub Pages site is a static frontend. The **Study Materials** page uses Firebase Authentication, Cloud Firestore, and Cloud Storage so authenticated users can upload private PDF, image, and video files. All placeholders must be configured before uploads work.

## 1. Create your Firebase project

1. Open [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. In **Project settings → General → Your apps**, add a **Web** app.
3. Copy the Firebase web app configuration to `assets/firebase-config.js`. Replace all `REPLACE_WITH_...` placeholders, including the exact `storageBucket` value from Firebase.
4. Do **not** commit any service-account JSON, private key, access token, or backend secret. Web SDK configuration is public and protected by security rules.

## 2. Enable email/password sign-in

1. Firebase Console → **Build → Authentication → Get started**.
2. Under **Sign-in method**, enable **Email/Password**.
3. Under **Settings → Authorized domains**, make sure `salmon-99.github.io` is allowed. Add it if missing.
4. The website offers sign-up, sign-in, password reset, and sign-out.

Any user who signs up gets **only their own private library**. If you want admin-only access or moderation, use custom claims and different rules instead of this personal-library model.

## 3. Create Cloud Firestore and secure it

1. Firebase Console → **Firestore Database → Create database**. Choose your desired region.
2. Start with **production mode** rather than publicly open test rules.
3. Firestore → **Rules**: paste the contents of `firebase/firestore.rules`, then **Publish**.
4. Files metadata is stored in `users/{uid}/materials/{documentId}`.

## 4. Create Cloud Storage and secure it

1. Firebase Console → **Storage → Get started**.
2. Choose a bucket and region and confirm the bucket name in `assets/firebase-config.js`.
3. In **Storage → Rules**, paste `firebase/storage.rules` and **Publish**.
4. Cloud Storage for Firebase generally requires a billing-enabled **Blaze** project. Check your current Firebase console billing requirement and rates. Set budget alerts to reduce surprise costs.

Files are stored at `users/{uid}/materials/{random-id}.{extension}` and limited to **50 MiB** each. Supported MIME types: PDF, JPEG, PNG, WEBP, MP4, WEBM. Both metadata and file rules require matching authenticated user IDs.

**Important:** Cloud Storage download URLs can include a persistent access token. Anyone who obtains that URL may access that file, even though ordinary Storage SDK reads are restricted. Do not share sensitive download URLs.

## 5. Commit configuration and deploy

GitHub → `assets/firebase-config.js` → Edit → paste the web app config → Commit to `main`.

GitHub Actions will run the Pages deployment. Then open:

https://salmon-99.github.io/fde-mission-2027/

Select **Study Materials** in the sidebar, create an account, sign in, and upload one small PDF as a test. Try viewing, downloading, and deleting it.

## 6. Troubleshooting

| Problem | What to check |
| --- | --- |
| Setup required | Config placeholders remain in `assets/firebase-config.js`. |
| auth/operation-not-allowed | Enable Email/Password sign-in. |
| auth/unauthorized-domain | Add `salmon-99.github.io` to Authentication authorized domains. |
| permission-denied / storage/unauthorized | Publish both rules, sign in, and confirm the correct Firebase project and bucket. |
| storage/quota-exceeded | Check Storage usage and billing. |
| Failed to upload | Confirm accepted file type and 50 MiB limit; try another file. |
| No files listed | Check Firestore creation, rules and browser console for errors. |
| GitHub Pages failed | Open repository → Actions and inspect the latest workflow run. |

## Architecture

Browser (GitHub Pages) → Firebase Authentication → Cloud Storage (bytes) + Firestore (metadata).

There is no custom Java/Spring Boot server in this implementation. Users' existing study progress remains in the browser's localStorage. Uploaded materials are associated with their Firebase account and available across devices after sign-in.

## Security considerations

- Rules are the primary authorization enforcement. Frontend checks alone are not security.
- Files are isolated by Firebase user ID. They are **not** publicly browseable in the interface.
- New user registration is open by default. For a single-admin upload dashboard, disable self-registration and provision users in the Firebase console, or implement custom claims.
- Firebase usage may incur cloud charges. Configure billing budgets and monitoring.
- Apply upload size/type validation in rules and UI; consider malware scanning for a publicly accessible service with untrusted users.
- Avoid embedding secrets or service-account credentials in the website.

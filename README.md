# Code with Mehtab

A hands-on coding school website by Mehtab Singh. Plain HTML, CSS and JavaScript — no build step.

## What's inside
- **Home, Courses catalog, Frontend Engineering course** (8 stages, 8 builds)
- **Lesson S0·L1 — How the Web Works**: video lecture with captions, animated round trip, sorting game, X-ray lab, live code missions, speed round, checkpoint quiz, flashcards, notes and "ask a doubt"
- **Code Lab**: HTML/CSS/JS playground with templates, console, saved snippets and download
- **Login** for students, teachers and admins, with role dashboards (progress, XP, badges, doubts, lessons, users, courses)

## Access and data
- Sign-in is **Google only**. Only accounts on the members list get in; anyone else is signed out.
- The owner `codewithmehtab70@gmail.com` is always a teacher and manages members from **Dashboard → Members**.
- Student progress, quiz scores, notes, doubts and an activity feed live in **Firebase Firestore**, so teachers see everything live.
- Security rules: `firestore.rules` (students can only read and write their own data).

## Firebase setup (once)
1. Create a project at https://console.firebase.google.com (Analytics off).
2. Authentication → Sign-in method → enable **Google**. Settings → Authorized domains → add `mehtabsingh1.github.io`.
3. Firestore Database → Create database (production mode, region `asia-south1`).
4. Firestore → Rules → paste `firestore.rules` → Publish.
5. Project settings → Your apps → Web app → copy the config into `assets/js/firebase-config.js`.
6. Sign in once as the owner first: that creates the starting member list.

## Run locally
```
python -m http.server 5510
```
Then open http://localhost:5510.

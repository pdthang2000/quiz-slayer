# Firebase setup (slice 8a, ADR-019)

Jackkie does these steps once, by hand, in the Firebase console. Nothing here is committed: the app config goes in `apps/mobile/.env` (git-ignored) and the service-account key stays outside the repo.

## 1. Create the project
1. Open https://console.firebase.google.com and sign in with your Google account.
2. **Create a project** (done 2026-12-05: project ID `quizslayer-18072000`). Name: `quizslayer` (Firebase may add a suffix to the project ID, e.g. `quizslayer-1a2b3`).
3. Google Analytics: turn it **off** (not needed; fewer data-sharing settings).
4. Stay on the free **Spark** plan. Do not add a billing account.

## 2. Turn on Email/Password sign-in
1. In the left menu: **Build → Authentication → Get started**.
2. Tab **Sign-in method → Email/Password → Enable** (the first switch only; leave "Email link (passwordless sign-in)" off) → **Save**.
3. Optional: **Settings → User actions**: keep "Enable create (sign-up)" on; the invite list in our API decides who gets in (ID-01, ID-03).
4. Optional: **Templates** lets you change the sender name of the verification and reset emails (e.g. "QuizSlayer").

## 3. Put the app config in `apps/mobile/.env`
1. **Project settings** (gear icon) → **General** → **Your apps** → the **Web** icon `</>`.
2. App nickname: `quizslayer-mobile`. Do **not** tick Firebase Hosting. **Register app**.
3. Firebase shows a `firebaseConfig` object. Copy four of its values into `apps/mobile/.env` (see `.env.example`):
   ```
   EXPO_PUBLIC_FIREBASE_API_KEY=<apiKey>
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=<authDomain>
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=<projectId>
   EXPO_PUBLIC_FIREBASE_APP_ID=<appId>
   ```
   These values are not secret: every app that uses Firebase ships them inside the app. They only name the project.
4. Restart Expo (`pnpm --filter @quizslayer/mobile start`) so it reads the new `.env`.

## 4. Service-account key for the API (needed from slice 8e)
The key gives full admin access to the Firebase project. Never commit it, paste it into a chat, or put it inside the repo folder.
1. **Project settings → Service accounts → Firebase Admin SDK → Generate new private key → Generate key**. A JSON file downloads.
2. Move it outside the repo and lock it down:
   ```sh
   mkdir -p ~/.secrets && chmod 700 ~/.secrets
   mv ~/Downloads/quizslayer-*-firebase-adminsdk-*.json ~/.secrets/quizslayer-firebase.json
   chmod 600 ~/.secrets/quizslayer-firebase.json
   ```
3. The API finds it through `GOOGLE_APPLICATION_CREDENTIALS=$HOME/.secrets/quizslayer-firebase.json` (read by `apps/api/src/identity/firebase-token-verifier.ts`). It is only used when `AUTH_MODE=firebase` (slice 8e); until then the API stays in demo mode.

## 5. Run the spike on the iPhone (slice 8a)
Done 2026-12-05: every check passed.

Open the app in Expo Go → **Settings → Firebase spike**, and check each line:
- [x] **Sign up** with a spare email and a password (6+ characters) → log says `verification email sent`; the email arrives (check spam).
- [x] Tap the link in the email, then **I've verified** → `emailVerified=true`.
- [x] Close Expo Go completely (swipe it away), open it again → the spike still says **Signed in**.
- [x] **Get token** → a long token (about 900+ characters).
- [x] **Sign out** → Signed out. **Sign in** again with the same email and password → Signed in.
- [x] Wrong password → log shows `auth/invalid-credential` (not a crash).
- [x] **Reset password** with the email filled in → the reset email arrives; set a new password; sign in with it.

If a step fails, copy the log line (it shows Firebase's error code) back to Claude.

## Free-plan limits (Spark, checked 2026-12-05)
See ADR-019, "Free-plan limits". For a handful of users none of them matter.

# Changelog

## 2026-12-05 — Slice 9c: QCoins API
- No rule changed. Built DP-80 (check-in, `POST /qcoins/check-in`), DP-84 (Today shows the balance, 🧊 streaks and the Unfreeze price), DP-73/DP-78 (`POST /practice/unfreeze`: one payment, every frozen streak continues; unfrozen days count in the streak and in Best, DP-69). DP-79: without an account, no QCoins and no Freeze. Details of the response shapes in ADR-020.

## 2026-12-05 — Q-60, Q-61 confirmed
- Q-60 (Jackkie): the names `User`, `UsernameChosen`, `UsernameChanged` and `QCoinWallet` are kept; their glossary rows are confirmed.
- Q-61 (a) (Jackkie): one Unfreeze pays for the distinct days missed by any frozen streak (DP-78 gains an example). Both match the code built in the continuous run, so no behaviour changed; a DP-78 test now pins the Q-61 example.

## 2026-12-05 — Checkpoint 8 passed; W33; ID-07 remembered emails
- New rule (Jackkie, Q-68): ID-07, the Sign in screen lists the emails that signed in on this phone (at most 3, newest first, × removes, W34). Kept in AsyncStorage on the phone only.
- New text (Jackkie, on the iPhone): W33, after "We sent a reset link to …" (W4) the Forgot password screen shows a "Sign in" button that goes back to Sign in. Forgot password tested end to end. Checkpoint 8 is done: tag `phase-8`.

## 2026-12-05 — Slice 8f: open sign-up
- No rule changed (ID-03 was changed on 2026-12-05). `User.signUp` no longer checks an invite list: any verified email gets its own new, empty account. Removed: `Invitation`, `InvitationRepository`, `EmailNotInvited` (403), the not-invited screen and its text (W7). ID-02 needs no invite list either: Jackkie's account is already linked to the demo user's id in `app_user` (8e).
- The `invitation` table is dropped (migration `20261205084949_drop_invitation`, with Jackkie's OK; backup taken first). Jackkie signed up with a second email on the iPhone: an empty app, as ID-03 says.

## 2026-12-05 — Slice 8e: sign-in switched on
- No rule changed. The API runs with `AUTH_MODE=firebase`. Jackkie's email was put on the invite list with the demo user's id (ID-02); his first sign-in linked his Firebase account to it, so all existing data (username `thangfkphan`) is his. A second email gets "This email is not invited." until slice 8f opens sign-up (ID-03 changed). Database backup taken first.

## 2026-12-05 — Slice 8d: sign-in screens; Q-62..Q-65 answered
- New rules (Jackkie): ID-05 "Sign out" on the "Check your inbox" and not-invited screens, Resend adds no message (Q-64); ID-06 the password is typed once, with a show/hide eye (Q-65). New texts W25..W27 sign-up errors (Q-62), W28, W29 Forgot password (Q-63).
- Q-66 (on the iPhone): the password switch is the words "Show" / "Hide" (W30); Sign in links to Sign up and back (W31, W32).
- ID-03 changed (Jackkie, Q-67): sign-up is open to anyone with the app; the invite list is retired (glossary) and removed in slice 8f.
- Built in `apps/mobile`: Welcome (Sign in / Sign up), Sign in, Sign up, Forgot password, Check your inbox, not invited, Choose a username, Sign out in Settings. The API client sends `Authorization: Bearer <token>` and, after a 401, retries once with a fresh token. The 8a spike screen is removed.

## 2026-12-05 — Slice 8a: Firebase spike passed on the iPhone
- No rule changed. Firebase project `quizslayer-18072000` created with Email/Password sign-in (Checkpoint 8.0 done). A throw-away Settings → Firebase spike screen proved the Firebase JS SDK in Expo Go: sign-up, verification email, sign-in kept after a restart, ID token, sign-out, wrong password, reset email. Free-plan limits recorded in ADR-019. The Mac moved to Node 24 (Expo SDK 58 needs 22.13+).

## 2026-12-03 — Slice 9b: QCoins stored, earned through the outbox
- No rule changed. `PrismaQCoinWalletRepository` stores the wallet, its ledger lines and unfrozen days (migration `qcoins` only adds tables; partial unique indexes back up one check-in and one first set per user and day). `EarnQCoinsForFinishedSet` reacts to `DailySessionFinished` (DP-75, DP-76, DP-85), idempotent per session; it asks Identity's public `HasAccount` first (DP-79: the demo user earns nothing).

## 2026-12-03 — Slice 9a: QCoins domain built
- No rule changed. DP-72..DP-78, DP-80..DP-85 tested in `packages/domain/src/daily-practice`: `QCOINS` constants, `frozenStreak` (Freeze computed from counted and started days), `unfreezePrice`, and the `QCoinWallet` aggregate (check-in, earnings for finished sets, Unfreeze with the confirmed price, never below 0). DP-79 (signed-in users only) is built in 9c.
- Provisional (continuous run): Q-61, the missed days of an Unfreeze = the distinct days missed by any frozen streak.

## 2026-12-03 — Slice 8c: Username built
- No rule changed. SOC-03, SOC-04 built and tested: `packages/domain/src/social` (`Username`, `Profile`, events `UsernameChosen` / `UsernameChanged`), use cases `ChooseUsername`, `ChangeUsername`, `GetMyProfile`, Prisma `profile` table (unique lower-case username), `GET /me`, `POST /me/username`, `PATCH /me/username` (If-Match).
- The API does not refuse other calls before a username is chosen; the app asks for it first (SOC-04, slice 8d).

## 2026-12-03 — Slice 8b: Identity built (sign-in off until 8e)
- No rule changed. ID-01..ID-04 built and tested: `packages/domain/src/identity` (`User`, `Email`, `Invitation`), `SignIn` use case with a `TokenVerifier` port, `IdentityModule` in the API (Prisma `app_user` and `invitation` tables, a global `AuthGuard`, `IdentityErrorFilter`: 401 NotSignedIn, 403 EmailNotInvited / EmailNotVerified).
- `AUTH_MODE=demo` stays the default, so the installed app keeps working; e2e tests run `firebase` mode with a fake verifier. `firebase-admin` v13 (Node 20).

## 2026-12-03 — Social: follow and a streak feed
- New context `contexts/social.md` (name draft). Confirmed by Jackkie: SOC-01 one-way follow, streaks shown in a feed (no friend list); SOC-02 no approval, the followed user is told and can remove a follower; SOC-03 a unique username, emails never shown; SOC-04 Instagram-like username rules (a–z 0–9 . _, lowercase, 3–30, change anytime, no display name); SOC-05 the feed shows only the current overall streak; SOC-06 no today mark, highest first, frozen = 🧊.
- Then: SOC-07 follow notices in an in-app Activity list (push later, B-29); SOC-08 follower / following lists with counts, seen only by their owner; SOC-09 silent unfollow; SOC-10 a profile with overall streak, Best and each track's streak (track names visible there, the feed stays minimal); SOC-11 anyone can open a profile, removed tracks hidden, only the overall Best, frozen = 🧊.
- The overall streak Jackkie asked for already exists (DP-19, Best: DP-69).
- Glossary drafts: Follow, Feed, Username, Profile. Open: Q-46 (wording).
- Daily Practice DP-84 (Q-42): how a frozen streak looks on the user's own Today and History screens; a 2-day gap costs two prices (first decided as one price, changed the same day: a second missed day must not be free).
- Build plan for accounts, coins and social written as Phases 8.0–10 in `docs/plan.md`, with checkpoints. Q-58 answered: a set finished late earns for its own day → DP-85.
- Q-46 answered: all 24 texts (W1..W24) accepted, written into identity.md, social.md and daily-practice.md.
- Glossary confirmed: **QCoin** (renamed from Coin), **Check-in** (renamed from Daily login; code `checkIn`), Invite list, Follow, Feed, Username, Profile. Rules, plan and ADR-019 use the new names.
- Proposed for review: ADR-020 (QCoins design: `QCoinWallet` in Daily Practice, ledger, earning by outbox, Freeze computed, Unfreeze stores unfrozen days per streak) and ADR-021 (Social design: `Profile`, `Follow`, `ActivityItem`, streaks read through a public Daily Practice query). Both accepted by Jackkie the same day. Q-59 answered: another user's streak uses their timezone → SOC-12.

## 2026-12-02..03 — Coins, Freeze and Unfreeze; sign-in with Firebase
- B-14 (streak freeze) modelled as **coins** (Daily Practice, DP-72..DP-83, all confirmed by Jackkie): a daily login earns X = 5 (first app open of the day while signed in), the first finished set Y = 10, each further set I = 2. A gap of 1–2 missed days **freezes** the streak; **Unfreeze** costs U × months of the longest frozen streak (U = 150, 30 days rounded up) and saves every frozen streak at once. It can be paid only on the day of return; a started set is still finished first (DP-52) before the day counts as missed. X, Y, I and U are constants in `packages/domain`. DP-06 changed: a gap of up to 2 days no longer resets the streak if unfrozen.
- Withdrawn on the way: Z = 7 × (X + Y) (DP-74), "several tracks earn several Y", a streak bonus on income. Each was corrected by Jackkie the same session.
- **Coins need a real login** (DP-79). Q-09 reopened: email + password sign-in through **Firebase Authentication** (ADR-019, accepted). New context file `identity.md`: ID-01 sign-in required, no guest mode; ID-02 today's demo data becomes Jackkie's account when the feature is finished; ID-03 invite list (a DB table); ID-04 email verified before the app opens.
- Glossary: Freeze and Unfreeze confirmed; Coin, Daily login and Invite list draft. Backlog: B-28 "QnA tab" (details to come). `subdomains.md` Identity row updated.
- Offline app affected (not changed, paused): it has no sign-in, so it has no coins (DP-79), and X/Y/I/U would be built into the app.
- Files: `contexts/daily-practice.md`, `contexts/identity.md` (new), `glossary.md`, `open-questions.md` (Q-09, Q-32..Q-48), `backlog.md`, `subdomains.md`, `decisions/ADR-019-firebase-authentication.md`.

## 2026-12-02 — Offline docs in one folder; stale plan text fixed
- The offline app's documents moved to `docs/offline/`: `plan.md` (was `docs/plan-offline.md`), `brief-2026-11-26.md` (was `docs/briefs/2026-11-26-offline-app.md`), `ddd-review.md` (was `docs/reviews/offline-ddd.md`), plus a new `README.md` with where the work stands and what to do first when it resumes (Checkpoint O1 smoke test, the open decision on the online plan's Checkpoints 4 and 6, the `start:dev` problem). Older changelog entries keep the old paths.
- Stale text fixed: status lines of both plans, CLAUDE.md "Work plan" and "Continuous run" (no run is active), README status, and boxes already done but never ticked (Checkpoint O0, Checkpoint O1 items 1–3, Checkpoint 5's tag, Checkpoint 6's DP coverage). No rule changed.

## 2026-12-01 — Daily Practice: answer feedback for color blindness, Edit then save
- Jackkie (red-green color blind) could not tell the right and wrong answer apart. DP-71 (confirmed): answer rows are marked "✓ Correct answer" / "✗ Your answer" / "✓ Your answer" besides the colors; colors are light green and deep red, far apart in lightness. Options were shown side by side with a color-blindness simulation; Jackkie picked "deeper red, lighter green + tick and X".
- DP-70 (confirmed): two buttons under a question that can be saved: "Save as card" (at once, DP-64 unchanged) and "Edit, then save" (always opens the card editor). The session view sends a new `draft` field whenever a card can be saved; `cardDraft` keeps its meaning for older app builds.
- Q-30 (provisional, built option a): the button and row words.
- Bug: the session's "4 / 10" counter (DP-18) was hidden behind the iOS header; it is now the first row of the scroll view. Layout gotcha added to both apps' CLAUDE.md.

## 2026-12-01 — Offline app Phase O1: the logic lives in packages/
- No rule changed. The domain of all three contexts moved to `packages/domain`, their use cases, query interfaces and the shared ports to `packages/application` (ADR-015). `apps/api/src` keeps only `api/`, `infrastructure/`, the Nest modules, DI tokens and Node adapters.
- New port `IdGenerator` (new ids without `node:crypto`). Use cases are plain classes without Nest decorators; Nest wires them with `useCase(Class, [deps])`.
- The offline app's Self-check runs the real `TagName`, `LocalDate` and `checkTimeZone` on the phone.
- CLAUDE.md (Stack, Repo layout, Folder layout, Keep the framework out of the domain), `apps/offline/CLAUDE.md`, ADR-006 and ADR-007 (amended by ADR-015) updated.
- Found on the way: the DP-03 integration test used today's date on a fixed session day and had failed since 2026-11-09 (fixed).

## 2026-12-01 — Offline app: Checkpoint O0 passed, ADR-015..018 accepted
- Jackkie ran the Self-check in Expo Go on the iPhone: 15 / 15 ✓ (Hermes Unicode, Intl time zones and Collator, randomUUID, SQLite transactions, 100 MB ZIP streaming, audio playback).
- Jackkie accepted ADR-015 (shared core packages), ADR-016 (offline storage and backup), ADR-017 (SQLite transactions and outbox), ADR-018 (quiz set import with media). The gate before Phase O1 is open.
- Still open: provisional answers O-01..O-11 wait for Jackkie's confirmation; IC-01..IC-03 and QI-01..QI-08 must be answered before Phase O5.

## 2026-11-28 — Offline app: importing cards and quiz sets with audio
- Jackkie's routine, all offline: edit cards and tags, import new cards and HSK / TOEIC quiz sets, study and practise.
- Confirmed (Jackkie): IMPORT-01 "Import cards" from a JSON file, each card through `createCard`; IMPORT-02 invalid cards are listed, the rest imported; IMPORT-03 ask first when a tag already has cards; IMPORT-04 "Import cards" and "Import quiz set" are separate. Quiz sets come with their audio and images (O-04, O-05 answered).
- Proposed: ADR-018 (one ZIP per quiz set with today's JSON format + `media/`; streaming unzip with `fflate` in Expo Go; media stored per quiz set; `media:` references in the existing fields; backups become a ZIP with the media).
- Plan: new Phase O5 (imports) before the real data move (now O6); O0 also checks unzip of a 100 MB ZIP on the iPhone.
- Glossary drafts: Import cards, Import quiz set, Media file. Open: IC-01..IC-03, QI-01..QI-08. Backlog: B-24, B-25 moved into v1; B-27 added.

## 2026-11-28 — Offline app: data fork, SQLite only in the app
- Jackkie: the logic moves to `packages/domain` (and `packages/application`); the SQLite wrapper lives only in `apps/offline/src/infrastructure/sqlite/`, not in a shared package; after the one-time import the phone's data has no link to Postgres.
- ADR-015/016/017 and `docs/plan-offline.md` updated: no `packages/sqlite` or contract suites run against Prisma; SQLite tests live in `apps/offline`; a golden backup file in `docs/` ties the one-time Postgres exporter to the phone's importer; new Phase O6 "Import quiz set" on the phone.
- O-01..O-11 answered provisionally at Jackkie's request (he confirms). Backlog B-24..B-26.

## 2026-11-28 — Offline app planned (docs only)
- Jackkie's brief (2026-11-26) stored in `docs/briefs/2026-11-26-offline-app.md`: a second Expo app, `apps/offline`, for one user, no server, data in SQLite on the phone; the domain moves to `packages/`; everything in Postgres moves to the phone once through a backup file.
- Proposed (not accepted): ADR-015 (domain and use cases in `packages/domain` and `packages/application`, Nest wires them with factory providers; amends ADR-006 and ADR-007), ADR-016 (SQLite tables mirror Prisma; backup = one deterministic, versioned JSON file; import is the one place that writes rows outside aggregates), ADR-017 (one queue for every core call on the phone; transactions without AsyncLocalStorage; outbox drained after each command, at start and on foreground; amends ADR-008 and ADR-014).
- New plan `docs/plan-offline.md`, phases O0 (Hermes check) → O1 (move) → O2 (SQLite + contract tests) → O3 (backup) → O4 (screens) → O5 (real data).
- Checked: `expo-sqlite`, `expo-file-system`, `expo-document-picker`, `expo-sharing`, `expo-crypto` are all "Included in Expo Go" (SDK 58 docs).
- Open questions O-01..O-11 (import replace, export, phone clock, offline media, new content, which copy is Jackkie's, texts, screen reuse).

## 2026-11-07 — Quizlet import tool
- Dev tool, no business rules: `/quizlet-import` (`.claude/skills/quizlet-import/`) imports a Quizlet set as cards with one tag through `POST /cards`.
- Card text goes from Quizlet's Export through the clipboard to a file, never retyped by the agent. Cards that are empty, over the CARD-02 limits or refused by the API go to `quizlet-invalid-cards.json` (gitignored) for Jackkie to edit; the rest import without stopping.
- The DDD review gate now blocks only real `git commit` commands, not text that mentions them.

## 2026-11-07 — DDD commit gate
- `/ddd-review` has a new Impact step: it lists what the diff changes beyond its own lines, reads every user outside the diff, and reports old data, older apps and dependent rules in a second table. An affected user with no test is a must fix.
- `docs/use-case-checklist.md` gained an "Impact outside the diff" section (items 16–18); the backward-compatible API item moved into it.
- The pre-commit hook runs `test:int` only when the database, events or the outbox are staged, and fails with one line if Postgres is not reachable.

## 2026-11-07 — Study: swipe and flip
- Changed STUDY-08 (Jackkie): a swipe left or right moves to the next card; going back is the Prev button. Before, a swipe right went to the previous card.
- Tap flips the card around its Y axis. The card follows the finger and flies off in the swipe's direction.

## 2026-11-06 — Slice 6f.1 Review touch-ups
- DP-69: the best streak is hidden while 0, on Today and in the History header; from 1 it shows "Best 1" and "Best: 1 day".
- `rules:coverage` checks every context in docs/domain/contexts/ by default, with one summary per context; naming a context lists its rules one by one. A test naming a rule ID that is in no context doc fails the run.

## 2026-11-06 — Review of 6e.1 and 6f
- Confirmed: R-17 (DP-65 example fixed: 🔥6 / 🔥7), R-18 (best streak hidden while 0, DP-69), R-19 (`QuestionsDeleted`), R-20 (Save as card works on a closed set, DP-68).
- To build (6f.1): hide the best streak while 0; `rules:coverage` checks every context by default.

## 2026-11-06 — Slice 6f Notes + Save as card editor (continuous run, end)
- Notes: `QuestionNote` per user and question, with a version (DP-41..DP-51). `PUT .../questions/:qid/note` with If-Match; `InvalidNoteText`, `CannotWriteNote`, `NoteChanged`. Additive migration: `question_note`.
- A session shows each answered question's latest note; on feedback, result and History, closed sets included (DP-45, DP-48, DP-68).
- App: "📝 Add note", Edit, counter, Save and Cancel (DP-66); "Discard your note?" on Next, Close and Back (DP-67).
- Save as card copies the note onto the back (DP-49). A card that doesn't fit opens the card editor, and the session read carries the filled-in card (DP-64).
- Question Bank raises `QuestionsDeleted` on a re-import that drops questions; their notes are deleted (DP-51).
- Provisional (not confirmed): R-17, R-18 (6e.1), R-19, R-20.

## 2026-11-06 — Slice 6e.1 Review fixes (continuous run)
- DP-52: answering after the end of the session's next day fails with `DailySessionClosed`; such a set opens view only, also from History.
- DP-63: Today shows "Finish yesterday's set · 3 / 10" with Continue. DP-65 tested. DP-69: best streak per track and overall, computed.
- DP-33: the mistake schedule counts from the answer's day; `QuizAnswered.day` is that day. Session, history and answer requests send `X-Time-Zone`; without it they use the session's timezone (ADR-013).
- DP-53: track settings and remove send If-Match; `TrackChanged`.
- Outbox: a failing event waits with backoff and no longer blocks newer ones; QuizProgress ignores an event older than the last answer (ADR-014). Additive migration: `outbox_event.next_attempt_at`.
- Daily Practice no longer imports `card-library/domain`; `CreateCard` takes a plain user id; ESLint now refuses another context's domain from application/, api/ and infrastructure/.

## 2026-11-06 — Review up to 6e
- Confirmed: DP-63 (Today shows "Finish yesterday's set" while DP-52 allows it), DP-64 (Save as card opens the card editor when the card doesn't fit; replaces "button hidden" in DP-40 and DP-49). (R-1..R-5)
- Confirmed: DP-65 (streak shows 0 while yesterday is unfinished), DP-66..DP-68 (note box, discard prompt, notes on closed sets), DP-63/DP-64 details, texts (R-6..R-15). Backlog B-23 "My notes". Confirmed: DP-69 best streak (R-16).

## 2026-11-04 — Checkpoint 6 review
- ADR-013 accepted; ADR-014 reviewed (two fixes for 6e.1).
- Every provisional choice of the run accepted: STUDY-13, STUDY-14, QB-12, DP-53..DP-62; texts and error messages as built.
- Changed: CONFLICT-01 now covers tracks (DP-53, `TrackChanged`); UI-09 drawer = Today, Cards, Tags, Trash (DP-62).
- Daily Practice glossary terms, events and errors confirmed.
- Plan: 6e.1 review fixes, then 6f Notes, as one continuous run.

## 2026-11-04 — Notes on questions
- Confirmed: a private Note per user and question (DP-41..DP-51): written after answering, up to 1,000 characters, kept across days, latest shown in History, copied onto the card by Save as card, CONFLICT-01 applies.
- Glossary: Note (confirmed); errors `InvalidNoteText`, `CannotWriteNote`, `NoteChanged` (draft).
- Plan: slice 6f (Notes) added after the Checkpoint 6 fixes.
- Confirmed: DP-52 — a started set can be finished until the end of the next day; after that view only (G-17, found reviewing the run).

## 2026-11-03 — Phase 6e Daily Practice mobile (continuous run, end)
- App: Today screen (first drawer item, start screen), quiz screen for single and reading-group quizzes (audio player when a quiz has audio), feedback + explanation, Save as card, result + answers, History, Settings → Tracks (add from question tags with counts, kinds, daily size, remove).
- Every Daily Practice rule DP-01..DP-40 has a test.
- Provisional (not confirmed): G-1 (changes UI-09), G-2, G-5 built; G-15 quiz flow; G-16 texts.
- `expo-audio` added (works in Expo Go).

## 2026-11-03 — Phase 6d Daily Practice API (continuous run)
- Endpoints for Today, Start/resume, answer, session, history, tracks, track options, Save as card (daily-practice.md → API).
- Error table for Daily Practice added as draft (messages provisional, G-14).
- Provisional (not confirmed): G-13 (no versions on track settings, track order, history includes today).
- Card Library exports `CreateCard` for "Save as card"; Question Bank's public services take plain string ids.

## 2026-11-03 — Phase 6c Outbox + QuizProgress reaction (continuous run)
- ADR-014: transactional outbox (B-10 done). `QuizAnswered` is stored with the answer and delivered after commit; QuizProgress applies DP-33 idempotently.
- AnswerQuiz use case (answers a whole quiz, G-7).

## 2026-11-03 — Phase 6b Question Bank + persistence (continuous run)
- Question Bank domain: Quiz Set (Private by default, QB-02), quizzes checked against their kind (QB-06, DP-07), question tags with the TAG-01 rules (QB-07), on the group (QB-08), no tag repeating the kind (QB-09).
- Prisma: quiz_set, quiz, question, quiz_tag, track, daily_session, quiz_progress (additive migration; CHECK backstops for choices, daily size, mistake stage, NFC tag names).
- Seed: `pnpm --filter @quizslayer/api seed` loads `hsk4-sample.json` as System content; re-running keeps quiz ids.
- Provisional (not confirmed): G-12 which tag names QB-09 refuses.

## 2026-11-03 — Phase 6a Daily Practice domain + ADR-013 (continuous run)
- ADR-013 (proposed): aggregates Track, DailySession, QuizProgress; buildDailySet domain service; streaks computed from finished sessions; the phone sends its timezone (`X-Time-Zone`) with each request; events and commands renamed (QuizAnswered, DailySessionStarted, DailySessionFinished).
- daily-practice.md: Events, Commands, Aggregates sections rewritten (still draft). Glossary: design terms, events and errors added as draft.
- Provisional (not confirmed): G-7 group answered as one, G-8 track kinds, G-9 no set when nothing matches, G-10 re-adding an active track, G-11 order inside a set.

## 2026-11-03 — Phase 4d Study (continuous run)
- Built STUDY-01..STUDY-12 in the app: Study button on the Cards screen and a tag's card list, study screen with progress, Prev/Next, swipe, flip, Shuffle (unseen only), front/back switch remembered on the phone, "Done!" screen.
- Provisional (not confirmed): C-62 texts, C-63 Shuffle on the first card, C-64 Study again.
- rules:coverage now reads tests that name several rules (`TRASH-05, TRASH-14: …`).

## 2026-11-03 — Plan for a continuous run
- plan.md: status updated; Phase 5 done (DP-01..DP-40); continuous run 4d → 6e; Phase 6 split into 6a–6e (domain + ADR-013, persistence + seed, outbox, API, mobile); Save as card no longer depends on the outbox; Phase 7 points to B-17/B-21.
- CLAUDE.md: "Continuous run" rules (build provisional, log, don't stop).
- G-1, G-2, G-5 provisional (built in 6e); G-6 → backlog B-22.

## 2026-11-03 — Save as card details
- Confirmed: "Save as card" only on single text questions; front = question + choices, back = answer + explanation, tag = track's tag; hidden if the front would exceed 500 characters (DP-40, G-3, G-4). Open: G-1, G-2, G-5, G-6.

## 2026-11-03 — Strategic docs confirmed
- Confirmed: subdomains; context map updated ("Save as card" is a user action calling createCard, not an event; QuizProgress reacts to QuizAnswered); Quiz Set owner System/User.
- Backlog: "published" flow goes with the import feature (B-17); Q-12 → B-21.

## 2026-11-03 — Fix
- question-bank.md: QB-11 text was missing (an edit didn't apply); now written.

## 2026-11-03 — Mistake schedule
- Confirmed: DP-33 schedule (next day → 3 days → 7 days → retired; wrong → next day again); DP-34 not-yet-due mistakes wait; DP-35 extra due mistakes before old quizzes; DP-36 half rounds down; DP-37 progress per user and quiz; DP-38 progress kept when a quiz leaves the pool. Set-building steps written out. Backlog B-19, B-20.
- Confirmed: a quiz appears at most once per day across tracks; a short set stays short (DP-39, X-2, X-3).

## 2026-11-03 — Picking details
- Confirmed: seen = answered (DP-27); pool starts over oldest-first (DP-28); a group with one wrong comes back whole (DP-29); due mistakes first, max half (DP-30); set chosen on Start (DP-31); "Saved ✓" (DP-32). Backlog B-18 "Practice more". P-3 under discussion.
- Workflow: Claude's code changes go to a branch + pull request; docs-only changes go straight to main; commits under Jackkie's name with a Claude co-author line.

## 2026-11-03 — Daily Practice rules complete
- Confirmed: a day of practice DP-20..DP-26 (feedback after each quiz, in order, resume the same day, finished = all answered, no timer, unlimited audio replay, history); DP-01 and DP-03 confirmed; DP-04 replaced by DP-08.
- Confirmed: no Test/Level/Section fields, everything is a question tag (QB-11, M-1, M-5). Glossary: Daily Practice and Question Bank terms confirmed (Test, Section dropped; Item → Question, Item Group → Group).
- Confirmed: Trash wording "Trashed … ago" with weeks after 14 days (TRASH-13, C-61).

## 2026-11-02 — Streaks and first questions
- Confirmed: per-track streaks plus one overall streak (any track finished) (DP-19).
- First questions for Phase 6: a sample file in the repo loaded by the dev seed (50 original HSK4 questions); the import feature stays in the backlog (B-17).

## 2026-11-02 — Import file later
- The import file feature moves to the backlog (B-17), with the I-1..I-6 proposals undecided.

## 2026-11-02 — Track settings
- Confirmed: per-track kinds and daily size 1–50, default 10 (DP-12); changes apply from the next set (DP-13); too few questions → what's there + message (DP-14); add/remove tracks anytime, history kept (DP-15); no "Save as card" on audio kinds (DP-16).
- Confirmed: a daily set counts quizzes, a group = 1 quiz (DP-17); progress in quizzes, result in questions (DP-18); glossary "Quiz" replaces "Slot".

## 2026-11-02 — Question Bank: kinds and tags
- Confirmed: kind is a fixed field (4 kinds, QB-06); question tags with Card-tag rules but a separate list (QB-07); a group's tags are on the group (QB-08); tags never repeat the kind (QB-09); pool = system + own (QB-10).
- Confirmed: a track is one question tag; filters later (DP-11, T-b, backlog B-16). Pending: M-1, M-5.

## 2026-10-31 — Daily Practice, first answers
- Confirmed: DP-05 day = phone timezone, session belongs to the day it started (Q-01); DP-06 missed day gone, streak resets (Q-03); DP-07 multiple choice only in v1 (Q-04); DP-08 unseen questions + mistakes back after 1/3/7 days (Q-05); v1 users = Jackkie only (Q-10); v1 content from an imported file (Q-14).
- Backlog B-14 streak freeze, B-15 more answer types.
- Confirmed: several tracks at once, each with its own daily set and streak (DP-09, Q-07); "Save as card" button on wrong answers (DP-10, Q-06). Open: Q-06a, Q-07a, Q-07b.

## 2026-10-31 — Study details (4d)
- Confirmed: STUDY-07..12 — Study button on the Cards screen and a tag's card list (disabled at 0); progress, Prev/Next and swipe; Shuffle reshuffles only unseen cards; front/back switch anytime, remembered on the phone; "Done!" screen; no resume; edited cards show as fetched (S-6..S-15).

## 2026-10-31 — Phase 4c review
- Confirmed: Trash rows show the front + "2 days ago", tap flips, ⋯ Restore · Delete permanently (TRASH-13, C-58); delete permanently asks first (TRASH-14, C-59); Trash texts (UI-16, C-60).

## 2026-10-29 — Phase 4b.1 review
- Confirmed: Undo of "+ Add cards" confirms with "Removed from #Dog", without Undo (CARDTAG-08, UI-16, C-57).

## 2026-10-29 — Phase 4b review
- Confirmed: tap on a tag opens its cards (UI-06, C-52); 4b app texts (UI-16, C-53); 101st tick refused with a toast (C-54); adding cards gets an Undo toast (CARDTAG-08, C-55); several tags open at once and rows flip in ⋯ → Tags (UI-14, C-56); Undo of a remove says "Put back in #Dog" (CARDTAG-07).

## 2026-10-29 — Phase 4b (mobile: Tags)
- Tag list: A–Z colored buttons with counts, long-press sheet Show cards · Rename · Delete (UI-03, UI-05, UI-06). Rename shows the merge preview and resends with confirmMerge (TAG-08, TAG-15); delete asks again with the new count after TagChanged (TAG-16).
- A tag's card list: ✕ per row, checkboxes + Remove (n) with Undo, "+ Add cards" picker with greyed cards at 20 tags, 100 per action (CARDTAG-07, CARDTAG-08). ⋯ → Tags expands a card's tags on demand (UI-14).
- New open questions C-52..C-56 (tap on a tag, app texts, the 101st tick, after adding, UI-14 details).

## 2026-10-27 — Theme option
- Confirmed: Settings at the bottom of the drawer with Appearance System / Light / Dark, kept on this phone only (UI-17, C-51). UI-09 and UI-12 updated to point to it.

## 2026-10-26 — Phase 4a review
- Confirmed: app drops a leading "#" in the chip input (UI-01, C-50); "Discard changes?" only with unsaved changes (UI-15, C-49); Undo toast 5 s (UI-13, C-48); app messages (UI-16, C-47).
- phase-3.1 tag stays where it is.

## 2026-10-26 — Phase 4a (mobile: Cards)
- apps/mobile scaffolded (Expo SDK 58); stack in ADR-012. Repo pins Node 24 (`.nvmrc`).
- Cards screen: front-only rows that flip on tap, ⋯ Edit · Tags · Delete, Undo toast, search, tag chip filter, load more, pull to refresh. Card editor with chip input and autocomplete. Versions sent in If-Match.
- rules:coverage also counts the app's tests (UI rules).
- New open questions C-47..C-50 (app text, toast time, discard prompt, leading "#").

## 2026-10-25 — Phase 3.3 (backend)
- Implemented TAG-16 for every path (C-45): editor Save, createCard, trash and restore change the versions of the tags whose Active cards changed, in the same transaction.
- Implemented C-46: tag-list add/remove check the tag's version.
- API (technical): every version travels in the If-Match header; tag-list remove is POST /tags/:id/cards/remove (no DELETE carries a body).

## 2026-10-25 — Phase 3.2 review
- Confirmed: a tag's version changes with its name or its list of Active cards, from any path (editor Save, trash/restore, tag list, merge) (TAG-16, C-45).
- Confirmed: adding/removing cards through a tag's list also sends the tag's version (TAG-16, CARDTAG-07/08, C-46).

## 2026-10-25 — Phase 3.2 (backend)
- Implemented CONFLICT-01: every card action sends its version (CARD-08), tags have versions (TAG-16, `TagChanged`), empty trash sends the newest "trashed at" (TRASH-11).
- Implemented CARDTAG-07 / CARDTAG-08 (ADR-011), the tag picker, Study reads (STUDY-01/02) and UI-14 reads.
- New open question C-45 (does a card Save change the tag's version?).

## 2026-10-25 — tag card lists and one conflict rule
- Confirmed: CONFLICT-01 — any change from an outdated view of a card, a tag or the Trash fails with 409 and nothing changes (C-44). Card actions all send the card version (CARD-08); tags get a version (TAG-16, `TagChanged`); empty trash also sends the newest "trashed at" (TRASH-11).
- Confirmed: a tag's card list can remove cards (✕ and checkboxes) and add cards (picker, full cards greyed out), all or nothing, max 100 per action (CARDTAG-07, CARDTAG-08, ADR-011, C-43). UI-05 and UI-14 updated.
- Backlog B-13: live updates between devices.

## 2026-10-25 — Phase 4 questions
- Confirmed: Study (STUDY-01..06): studies what the list shows; snapshot when Study is pressed; newest first + Shuffle; side choice (front default); flip + Next only; no limit. Loads ids first, content 20 at a time.
- Confirmed: UI-09 left side menu (Cards, Tags, Trash); UI-10 list shows front, tap flips, "⋯" menu Edit · Tags · Delete; UI-11 i18n with English default; UI-12 dark mode follows the phone.
- Backlog B-12: Quizlet-like study modes.
- Confirmed: UI-09 side drawer; UI-13 ⋯ → Delete moves to Trash at once with an Undo toast (C-42). 
- Confirmed: UI-14 ⋯ → Tags browses the card's tags with counts; cards load lazily on expand, 20 + Load more (C-41).

## 2026-10-25 — C-40 and B-11
- Answered C-40: a merge rolled back by a concurrent card save raises its own error `TagMergeFailed`, "Merge failed, try again." (glossary, Error handling).
- B-11 fixed now (Jackkie): transactions retry up to 3× on a Postgres deadlock, then 409 `TransactionConflict` "Try again." ADR-008 addendum. Removed from the backlog.

## 2026-10-25 — Phase 3.1
- Implemented CARD-08 (card version, `CardChanged` 409) and the revised C-38 (TAG-15 table).
- Commands table: editCard takes the version the editor was shown (CARD-08).
- New open question C-40 (merge failed by CARD-08: which message). Backlog B-11 (Save vs merge deadlock).
- DDD review written to docs/reviews/phase-3-ddd.md.

## 2026-10-25 — full review after Phase 3
- Confirmed: CARD-08 — a card save from an outdated view fails with `CardChanged` (Stale screen, 409); version per card (C-39).
- Revised C-38 (Jackkie): a confirmed merge only runs if the target is unchanged; anything else → 409 with a fresh preview (TAG-15).
- CLAUDE.md: "Decide alone vs ask Jackkie" section.
- plan.md: Phase 3/4 bullets match the confirmed commands (C-23, UI-08, TAG-15) and UI-06; Checkpoints 0–3 ticked. CARDTAG-06 says editCard, not tagCard.

## 2026-10-25 — Phase 3 review
- Confirmed: READ-06 — tags on a card shown A–Z, same dictionary order as READ-04 (C-37).
- Confirmed: error names `TagMergeNeedsConfirmation`, `TrashChanged`.
- Confirmed: C-33..C-36 as recorded (TRASH-12 paging, READ-05 AND, ADR-010, READ-04 dictionary order).
- CLAUDE.md: all times in UTC; query interfaces and read types live in application/; infrastructure may depend on domain/ and the application/ query interfaces only (lint rule updated).
- Backlog B-10: outbox for domain events before Daily Practice listens.
- Confirmed: a confirmed merge re-checks the tags after its lock; target renamed → always 409 with a fresh preview (TAG-15, C-38).
- Code (F1): a merge reloads both tags after the lock; F2: card-list cursor compared in UTC; F3: DTO guard of 100 tags (shape only, CARDTAG-03 stays in the domain).

## 2026-10-23 — Phase 3 (application + API)
- ADR-010 (accepted, C-35): empty trash in one transaction.
- Code: use cases createCard, editCard (CARD-07), moveToTrash, restore, deletePermanently, emptyTrash (TRASH-11), renameTag (TAG-15 preview, TAG-10 merge), deleteTag; queries for card list/search (READ-02/03/05), card detail, Trash (TRASH-12), Tag list (READ-04).
- Code: `card.setTags(tagIds)` applies a CARD-07 Save's tag list as a diff; `trashedAt` on Card (migration `card_trashed_at_search`, also enables `unaccent` for READ-03).
- Code: `TagRepository.findOrInsertByName` (INSERT ... ON CONFLICT DO NOTHING) for tag creation inside a transaction (ADR-009).
- HTTP: /cards, /trash, /tags; no POST /tags (UI-08). Domain errors mapped per the error table; `TagMergeNotAllowed` (otherUser) is answered as 404 `TagNotFound`.

## 2026-10-23 — Phase 3 questions
- Confirmed: Trash tab loads 20 at a time with the total count (TRASH-12, C-33).
- Confirmed: several tag chips = cards with all of them (READ-05, C-34).
- Confirmed: empty trash in one transaction, all or nothing (TRASH-11, C-35, ADR-010).
- Confirmed: Tag list A–Z in dictionary order, ignoring case and accents (READ-04, C-36).
- Confirmed: no "New tag" button in v1 (UI-08, C-24).
- Confirmed: rename onto an existing name → 409 with merge preview, resend with `confirmMerge`; counts Active only (TAG-15, C-25).
- Confirmed: empty trash checks the count the user saw (TRASH-11, C-26).
- Confirmed: card list newest created first (READ-02, C-27); search front/back, case- and accent-insensitive (READ-03, C-28); Tag list A–Z (READ-04, C-29).
- Confirmed: Trash tab most recently trashed first; card gets `trashedAt` (TRASH-12, C-30).
- Draft names: `TagMergeNeedsConfirmation`, `TrashChanged`.
- Confirmed: the card editor saves front, back and tags in one request (CARD-07, C-23); Commands table confirmed.
- Confirmed: card list paging is cursor-based "load more", 20 per page (READ-02, C-31).
- Confirmed: Save with new tags runs in one transaction, all or nothing (CARD-07, C-32, ADR-009).

## 2026-10-23 — Phase 2 review
- Confirmed: `TagNoLongerExists` (Stale screen, 409) when a card is saved with a tag deleted/merged meanwhile (C-21).
- Confirmed: CARD-04 enforced in use cases (`findByIds`) and by the DB (`card_tag.user_id` + composite FKs) (C-22).
- Confirmed: C-20 was answered by Jackkie.
- ADR-008 accepted.
- Code: `TagNoLongerExists` thrown by the card repository on a card_tag tag foreign-key failure; it carries the ids of the cards in the failed save, because the DB does not say which one.
- Code: migration `card_tag_owner` (card_tag.user_id, UNIQUE (id, user_id) on card and tag, composite FKs with cascade); existing rows get user_id from their card. `TagRepository.findByIds`.
- Code: TAG-10 performance — transactions get timeout 30 s / maxWait 5 s; `saveAll` writes CardTags in bulk (one deleteMany + one createMany). A 1000-card merge test passes.

## 2026-10-23 — Phase 2 (persistence)
- Confirmed: a TAG-03 race (DB unique constraint rejects a tag name) fails with `TagNameTaken`, Race, 409 (C-20). Added to the error table and glossary.
- ADR-008 (proposed): transactions are carried by AsyncLocalStorage, not a `tx` parameter. TAG-10 sketch updated to match.
- DB column for card state is `state` (glossary "Card state"), not `status`.

## 2026-10-22 — Phase 1 review
- Confirmed: `TagsMerged` is the only event of a merge and means tag A is gone; no `TagDeleted` for A (C-17).
- Confirmed: Card Library error names.
- Confirmed: Error handling table (kind, HTTP, message per error) in card-library.md (C-18).
- Confirmed: CARD-06 — a card is edited only if its content changes (C-19).
- Confirmed: C-09..C-16 were answered by Jackkie.
- Renamed `card.replaceTag` → `card.replaceTagForMerge` (CARDTAG-04, TAG-10, ADR-004) so the name says it is for merges only.

## 2026-10-22 — Phase 1 gaps (Card Library domain)
Questions found while writing the domain classes, answered by Jackkie:
- Confirmed: adding a tag the card has / removing one it lacks is a no-op (CARDTAG-05, C-09).
- Confirmed: move to trash on a trashed card / restore on an active card is an error (TRASH-10, C-10).
- Confirmed: front/back stored as NFC with the ends trimmed; length counted after trimming (CARD-05, C-11).
- Clarified TAG-01: "digits" means decimal digits (Unicode Nd) only (C-12).
- Confirmed: a tag stores a color key from 12 names; the app maps keys to light/dark colors (TAG-13, UI-07, C-13).
- Confirmed: duplicate tags in one input are kept once; the 20-tag limit is checked after (CARDTAG-06, C-14).
- Confirmed: renaming a tag to its current name is a no-op (TAG-14, C-15).
- Confirmed: Card Library Model and Events, plus `TagsMerged` (C-16).
- Glossary: Tag color, Card Library events and errors. Error names `InvalidCardFront`/`InvalidCardBack`, `InvalidTagColor`, `TagNotOnCard`, `TagMergeNotAllowed` are draft (name only).

## 2026-10-22 — repo layout
- ADR-007: one repo with pnpm workspaces (`apps/api`, `apps/mobile`, `packages/`, `docs/`).
- CLAUDE.md and plan Phase 0/4 updated for the new paths.

## 2026-10-22 — hosting
- H-01: API hosted on a VPS (Nest + Postgres in Docker). Lambda → backlog B-09.

## 2026-10-22 — mobile frontend
- ADR-006: React Native + Expo, UI only; iPhone first (local build), Android APK for friends.
- UI-06 adapted to mobile: long-press → bottom sheet.
- New open question H-01: API hosting.

## 2026-10-22 — naming
- Confirmed: a user's collection of questions is a **Quiz Set** (Q-13).

## 2026-10-22 — visibility, mobile direction
- Confirmed: Public/Private per set, Private by default, no copying in v1 (QB-01..05).
- Confirmed: cards and tags private per user (CARD-04).
- Confirmed v1 scope: mobile first (React Native), online-only, installed on own phone outside stores; web later.
- Backlog: B-05 copy permission, B-06 public cards, B-07 moderation, B-08 web app.
- New: Q-13 name for a user's set. Q-12 deferred.

## 2026-10-22 — auth and content source
- Confirmed: demo user only in v1 (Q-09); keep userId everywhere.
- Confirmed: content mostly user-provided, plus a system-provided set (Q-08).
- New open questions: Q-11 user content visibility, Q-12 origin of system content.

## 2026-10-22 — stack and plan
- ADR-005: NestJS + Prisma + PostgreSQL, modular monolith.
- CLAUDE.md: folder layout, strict "framework out of the domain" rules, test naming by rule ID.
- docs/plan.md: build plan with checkpoints.

## 2026-10-20 — tag merge design
- Confirmed: TAG-10 — merge in one transaction, each card through `card.replaceTag(A, B)`, tag rows locked (option A2).
- New: CARDTAG-04 `replaceTag` (only tag change allowed on a trashed card). TRASH-02 notes the exception.
- ADR-004 added. CLAUDE.md: rules checked in the domain before DB; cross-aggregate transaction only with an ADR.
- Card Library: no open questions, no drafts.

## 2026-10-20 — naming
- Confirmed: official terms are Card, CardTag, Card Library (C-06, C-07).
- Renamed "tagging" → CardTag in docs; rule IDs TAGGING-xx → CARDTAG-xx.

## 2026-10-20 — drafts resolved
- Confirmed: TAG-09 (merge moves trashed cards' tags), TRASH-07 (empty trash confirm), UI-03 (delete tag confirm), UI-06 (tag buttons + tooltip), UI-07 (fixed readable palette).
- Confirmed: no auto-purge in v1 (TRASH-08); 30-day auto-delete → backlog B-04.
- Confirmed: delete always goes to Trash (TRASH-09).
- TAG-10 risks written down; still draft.
- Pending: C-06 / C-07 naming (consistency check).

## 2026-10-20 — limits and tag color
- Confirmed: front max 500, back max 3000, counted in code points after NFC (CARD-02).
- Confirmed: max 20 tags per card (TAGGING-03).
- Confirmed: new tags get a random stored color; rename keeps it (TAG-12). User-chosen color → backlog B-03.
- Draft: random color from a fixed readable palette (UI-07).

## 2026-10-20 — where tags are edited
- Confirmed: on a card, tags can only be added or removed (UI-04).
- Confirmed: tags are renamed only from the Tag list; a rename applies to every card (TAG-11, UI-05).
- Draft: Tag list as colored buttons with a tooltip (Show cards, Rename, Delete) (UI-06). New question C-08 (tag color).

## 2026-10-20 — card content
- Confirmed: front and back required (CARD-01); plain text in v1 (CARD-03), images/audio in backlog (B-02).
- Confirmed: renaming a tag to an existing name merges, with an explicit UI confirmation (TAG-08).
- Draft: merge moves trashed cards' taggings too (TAG-09); merge is one transaction across aggregates (TAG-10).
- Still open: C-02 max length, C-04 max tags per card.

## 2026-10-20 — initial model
- Created the docs structure, CLAUDE.md and the `/domain-interview` skill.
- Card Library started fresh (old Flex Card backend is reference only).
- Confirmed: tag naming (NFC, allowed chars, case-sensitive, unique per user), empty tags kept, tags created on save, delete tag = tag + taggings (cards stay), remove tag from card = one tagging only.
- Confirmed: card Trash (move to trash, restore with tags, delete permanently, trashed = hidden + read-only).
- Confirmed: reads are named by card state; no DB view.
- Confirmed: chip input for tags; client-side autocomplete.
- Daily Practice, Question Bank, Content Ingestion: drafts from the planning chat.
- ADRs: 001 docs-first, 002 delete policy, 003 NFC.

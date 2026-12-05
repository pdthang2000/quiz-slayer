# QuizSlayer — build plan

Status (2026-12-02): Phases 0–6 built and tagged (`phase-0` … `phase-6f.1`). Open: Checkpoint 4 and Checkpoint 6 (a week of real use each, plus the tags `phase-4` and `phase-6`) and Phase 7 (later). Next (2026-12-03): Phases 8–10, accounts, QCoins and social (modelled 2026-12-02..03, plan below); Phase 8 starts after Checkpoint 8.0. Whether the offline app's Checkpoint O6 replaces Checkpoints 4 and 6 is waiting for Jackkie (`docs/offline/README.md`).
Offline app (`apps/offline`, one user, SQLite on the phone): separate plan and notes in `docs/offline/` (in progress since 2026-12-01; paused 2026-12-02 at Checkpoint O1).
Sizes are rough effort, not dates: S = a sitting, M = a few sittings, L = a week or more of evenings.

Order: finish Card Library end-to-end first (small, fully modelled), then model and build Daily Practice (the core).

```
Phase 0 Setup ─► 1 Card domain ─► 2 Persistence ─► 3 API ─► 4 Frontend
                                                                │
              7 Ingestion ◄─ 6 Daily Practice code ◄─ 5 Daily Practice model

8.0 Gate ─► 8 Accounts (Firebase) ─► 9 QCoins, Freeze, Unfreeze ─► 10 Social (follow, feed, profile)
```

---

## Phase 0 — Project setup (S)
- `git init`, first commit with the docs.
- pnpm workspace at the root (ADR-007): `apps/api` now; `apps/mobile` is scaffolded at the start of Phase 4.
- Nest app scaffold in `apps/api`, strict TypeScript, Jest.
- PostgreSQL via `docker-compose.yml` at the root; Prisma initialised in `apps/api` (empty schema).
- ESLint `no-restricted-imports` rule on `apps/api/src/**/domain/**` (blocks `@nestjs/*`, `@prisma/client`, `class-validator`, `class-transformer`, and imports from other layers).
- Folder skeleton for `apps/api/src/card-library/` (domain, application, infrastructure, api).

🔍 **Checkpoint 0**
- [x] `npm test` and `npm run lint` pass.
- [x] Proof the guard works: add `import { Injectable } from '@nestjs/common'` in a domain file → lint fails → remove it.
- [x] `docker compose up` starts Postgres; `npx prisma migrate dev` runs.
- [x] Commit tagged `phase-0`.

---

## Phase 1 — Card Library domain, pure TypeScript (M)
Source: `docs/domain/contexts/card-library.md`. Tests first, named by rule ID.
- Value objects: `TagName` (TAG-01), `CardFront` / `CardBack` (CARD-01, CARD-02), `TagColor` (TAG-12, UI-07 palette).
- `Card` aggregate: create, edit, addTag, removeTag, replaceTagForMerge (CARDTAG-04), moveToTrash, restore, state rules (TRASH-*, CARDTAG-*).
- `Tag` aggregate: create, rename.
- Domain errors (`CardIsTrashed`, `TooManyTags`, `InvalidTagName`, ...).
- Domain events (`CardMovedToTrash`, `TagsMerged`, ...).
- Repository interfaces (no implementation yet).
- Small script `npm run rules:coverage`: lists every rule ID in `card-library.md` and whether a test name starts with it.

🔍 **Checkpoint 1**
- [x] `rules:coverage` shows every domain-level `confirmed` rule covered (UI-* and READ-01 are covered in later phases).
- [x] No imports from Nest or Prisma in `domain/` (lint passes).
- [x] You read `Card.ts` and can map every public method to rule IDs. Anything you can't map is either missing from the docs or shouldn't be there.
- [x] Commit tagged `phase-1`.

---

## Phase 2 — Persistence (M)
- Prisma schema: `card` (state, front, back), `tag` (name, color), `card_tag`; unique `(user_id, name)` on tag (TAG-03); cascade delete of `card_tag` (TAG-06, TRASH-05).
- Optional DB guard: `CHECK (name IS NFC NORMALIZED)` (ADR-003).
- Repositories + mappers: `findActive`, `findTrashed`, `findByTag` (Active + Trashed, for merge), `save`, `saveAll`, `delete`.
- Row lock for merge via `$queryRaw` (`SELECT ... FOR UPDATE`) in the tag repository (TAG-10).
- Integration tests against real Postgres (not mocks).

🔍 **Checkpoint 2**
- [x] READ-01: a trashed card is not returned by any Active read (one test per read).
- [x] TAG-03: inserting a duplicate tag name fails at the DB too.
- [x] TAG-10: a merge where one card throws rolls back completely (cards and both tags unchanged).
- [x] TRASH-04 / TRASH-06: restore brings tags back; a tag deleted while the card was trashed is gone after restore.
- [x] No Prisma type leaks outside `infrastructure/`.
- [x] Commit tagged `phase-2`.

---

## Phase 3 — Application + API (M)
- Use cases (Commands table, C-23): createCard, editCard (front, back and tags in one Save, CARD-07), moveToTrash, restore, deletePermanently, emptyTrash, renameTag (merge: TAG-08, TAG-10, TAG-15), deleteTag; list/search queries. No tagCard/untagCard/createTag (C-23, UI-08).
- Controllers + DTOs; exception filter mapping domain errors → HTTP (e.g. `CardIsTrashed` → 409, `InvalidTagName` → 400).
- User: single demo user (Q-09, confirmed). Keep `userId` on every aggregate and query so real login can be added later.
- Merge confirmation: rename onto an existing name → 409 with the preview counts, resend with `confirmMerge` (TAG-15).

🔍 **Checkpoint 3**
- [x] End-to-end scenario passes via HTTP:
  1. create [Dog | a mammal that barks] with #Animals #pitbull → both tags exist
  2. rename pitbull → Animals → merge preview, then merge → Dog has only #Animals
  3. move Dog to trash → hidden from list and tag count
  4. restore → Dog back with #Animals
- [x] No domain rule in controllers (spot-check every controller).
- [x] Run a DDD review skill (`ddd-validate` or `wondelai`) on `src/card-library`; fix or document every finding.
- [x] Commit tagged `phase-3`.

---

## Phase 4 — Card Library mobile app (M–L)
React Native with Expo (ADR-006), online-only. Scaffold `apps/mobile` in the workspace and give it its own CLAUDE.md (UI only; no business rules; never import `apps/api`). Test on Jackkie's iPhone (local build, free Apple ID); friends get an Android APK.
UI-06 is already in mobile form (long-press + bottom sheet).
Hosting for testing outside home Wi-Fi: a VPS running Nest + Postgres in Docker (H-01). At home, the phone uses the Mac's LAN IP.
Stack: ADR-012 (Expo SDK 58, Expo Router drawer, TanStack Query, i18next). API client sends versions in `If-Match` (CONFLICT-01), maps every error code to an i18n message (UI-11), reloads the screen on `CardChanged` / `TagChanged` / `TrashChanged`; screens reload on return; pull to refresh on every list.

Built in four slices. After each: tests, lint, tsc, commit, tag. 4a–4d are done (tags phase-4a..phase-4d).
- **4a Cards** — list (front only, tap flips, ⋯ Edit · Tags · Delete, UI-10; Undo toast, UI-13), search + tag chip filter (READ-02/03/05), load more, editor with chip input + autocomplete (UI-01, UI-02, CARD-07, CARD-08). → tag `phase-4a`
- **4b Tags** — Tag list A–Z as colored buttons, long-press bottom sheet Show cards · Rename · Delete (UI-03, UI-05, UI-06, TAG-15 merge dialog), ⋯ → Tags view (UI-14), a tag's card list with ✕ / checkboxes / Remove (n) and the "+ Add cards" picker (CARDTAG-07/08, 100 cap in the app). → tag `phase-4b`
- **4c Trash** — newest trashed first, load more, total, restore, delete permanently, empty trash dialog with count (TRASH-07, TRASH-11, TRASH-12). → tag `phase-4c`
- **4d Study** (STUDY-01..12) — Study button on the Cards screen and a tag's card list; ids first then content 20 at a time; progress, Prev/Next + swipe; newest first + Shuffle (unseen only); front/back switch remembered on the phone; "Done!" screen; no resume. → tag `phase-4d`

🔍 **Checkpoint 4**
- [ ] You use it yourself for real study for a week.
- [ ] Every friction you hit is written into `open-questions.md` or `backlog.md`, not fixed silently.
- [ ] Commit tagged `phase-4` (Card Library v1).

---

## Phase 5 — Model Daily Practice, docs only (M)
Done 2026-11-03. All business rules are `confirmed`: DP-01..DP-40, QB-06..QB-11, glossary terms for both contexts, subdomains and context map. First questions: `apps/api/prisma/seed/questions/hsk4-sample.json` (50 original HSK4 questions: 38 single, 3 reading groups).
Design (events, commands, aggregate boundaries) is proposed in Phase 6a as an ADR; Jackkie reviews it whenever he likes — work does not wait.

🔍 **Checkpoint 5**
- [x] `daily-practice.md` rules all `confirmed`; no open question blocks the aggregates.
- [x] Glossary terms for Daily Practice and Question Bank confirmed.
- [x] Commit tagged `phase-5` (tag the current docs commit at the start of the run).

---

## Continuous run (6e.1 → 6f) — finished
Both runs (4d → 6e, then 6e.1 → 6f.1) are done; no continuous run is active. Kept as the record of how they ran:
- Each slice ends with: tests, lint, tsc, rules coverage → commit → tag → next slice. No stop between slices.
- A behaviour question that comes up: build the recommended/provisional choice, log it in `open-questions.md` as "provisional, built", keep going.
- Stop only (a) after 6f, (b) if something can't be built provisionally because it's irreversible or destructive (data loss, schema change that drops data, pushing to a remote), or (c) if tests can't be made green.
- Jackkie's Checkpoint 4 (a week of real use) runs in parallel; his findings come back as new questions later.
- Everything 6e.1 and 6f need is confirmed (DP-41..DP-62, CONFLICT-01); a new question is still built provisionally and logged.

## Phase 6 — Daily Practice + minimal Question Bank (L)
Source: `daily-practice.md` (DP-01..DP-40), `question-bank.md` (QB-06..QB-11), context map.
- **6a Domain + design ADR (ADR-013)** — pure TypeScript, tests first by rule ID. Aggregates (proposal): `Track` (tag, kinds, daily size — DP-11, DP-12), `DailySession` (one per track per day; quizzes snapshot; answers can't change; finished = all answered — DP-01, DP-03, DP-17, DP-18, DP-21..DP-23), `QuizProgress` (one per user and quiz; the 1-3-7 schedule — DP-33, DP-37, DP-38). Set-building as a domain service (DP-27..DP-31, DP-34..DP-36, DP-39, steps written in daily-practice.md). Streaks per track + overall (DP-19, DP-23): computed or an aggregate — the ADR decides. Day = the user's timezone (DP-05): where the timezone lives — the ADR decides. → tag `phase-6a`
- **6b Question Bank + persistence** — Prisma models for quiz sets, quizzes (kind, single / group with passage or audio, questions, 2–6 choices, one correct, optional explanation), question tags (separate from Card tags, same rules — QB-07), owner System/User, tracks, sessions, progress. Seed script loads `hsk4-sample.json` as System content. Integration tests. → tag `phase-6b`
- **6c Outbox + QuizProgress reaction (B-10)** — `QuizAnswered` saved in the same transaction as the answer; delivered after commit; `QuizProgress` applies DP-33 idempotently. Integration test: crash between commit and delivery loses nothing. → tag `phase-6c`
- **6d API** — start today (DP-31, resume DP-22), answer (feedback DP-20), finish, today overview (tracks + streaks), history (DP-26), track list/add/remove/settings (DP-12..DP-15), "Save as card" → Card Library `createCard` (DP-10, DP-40; no event). Errors through the error table pattern. e2e tests. → tag `phase-6d`
- **6e Mobile** — "Today" screen as the first drawer item and the start screen (G-1), overall + per-track streaks (G-5), quiz screen for single and reading-group kinds (audio kinds: show a simple player only if content exists; the seed has none), feedback + explanation, result "23 / 28", history, Settings → Tracks (add from question tags with quiz counts, G-2; kinds; daily size). i18n texts provisional (log them). → tag `phase-6e`, then STOP.
- **6e.1 Review fixes** — (1) DP-52: answering after the end of the session's next day → `DailySessionClosed`; the app opens such a set view only (also from History). DP-63: Today shows yesterday's unfinished set ("Finish yesterday's set · 3 / 10", Continue) while it can still be finished (not for removed tracks). DP-65: the streak shows 0 while yesterday is unfinished (test it). DP-69: best streak per track and overall, computed; History header "Best: 12 days", small "Best 21" under the overall streak on Today. (2) DP-33: the mistake schedule counts from the day of the answer (phone's timezone at answer time, `X-Time-Zone`), not the session's day; `QuizAnswered.day` = answer day. (3) DP-53: track settings and remove send `If-Match` (missing → 428, malformed → 400, outdated → 409 `TrackChanged`), the app reloads on 409. (4) Outbox: failing events must not block newer ones (e.g. retry with backoff via a next-attempt time). (5) QuizProgress ignores an event older than its last applied answer. (6) Daily Practice must not import Card Library's domain (`card-library/domain/ids`); use what `CreateCard`'s public input takes. Tests named by rule ID for (1)–(3); integration tests for (4)–(5). → tag `phase-6e.1`
- **6f Notes (DP-41..DP-51)** — after 6e.1. Domain: `QuestionNote` (per user and question, text, version; DP-43, DP-46, DP-50, DP-51). Write: `PUT /practice/sessions/:id/questions/:qid/note` { text } with `If-Match` (empty text removes it; only for a question answered in that session, DP-45). Session read returns each answered question's note (DP-45, DP-48). Save as card adds the note to the back (DP-49). DP-64: when the card doesn't fit (front over 500 or back over 3,000 — with or without a note), Save as card opens the card editor filled in (front, back, the track's tag; all editable; red counter; Save off until it fits; Cancel saves nothing); Save creates the card through the same save-as-card endpoint (edited text optional in the body) and marks it saved (DP-32); back to the quiz/result with "Saved ✓", no pop-up. Note UI: DP-66 ("📝 Add note", Edit, counter), DP-67 (discard prompt), DP-68 (editable on closed sets). Texts: daily-practice.md after DP-68. Migration only adds a table. App: note box with Save on the feedback screen, the result screen and a History day (DP-45, DP-47); reload on 409. Tests named by rule ID. → tag `phase-6f`
- **6f.1 Review touch-ups** — DP-69: hide the best streak while 0 ("Best: 1 day" / "Best 1" from 1). `rules:coverage` checks every context by default. → tag `phase-6f.1`

🔍 **Checkpoint 6**
- [x] Jackkie reviews ADR-013 and the provisional choices logged during the run (2026-11-04).
- [ ] You do one full daily session per day for a week.
- [x] Rule coverage for DP-* complete (69 / 69, 2026-12-01).
- [ ] Commit tagged `phase-6`.

---

## Phase 7 — Content Ingestion (L, later)
The import feature (B-17: JSON file + media, re-import by id, draft → reviewed → published) and the origin of system content (B-21). Anti-Corruption Layer per source format.

---

## Phases 8–10 — Accounts, QCoins and social (modelled 2026-12-02..03)
Source: `contexts/identity.md` (ID-01..ID-04), `contexts/daily-practice.md` (DP-72..DP-84), `contexts/social.md` (SOC-01..SOC-11), ADR-019. Each phase needs the one before it: QCoins need a real login (DP-79), and the feed needs usernames and QCoins' frozen state (SOC-06).

Every slice ends the usual way: tests (named by rule ID), lint, tsc, `rules:coverage` → stage → `/ddd-review` → commit → tag. Stop at each 🔍 checkpoint for Jackkie. No continuous run unless Jackkie starts one.

The offline app is paused and is not touched by these phases (CLAUDE.md "Offline track is paused"). Phase 9 adds rules to `packages/domain`; when the offline track resumes, it decides what to do with them (it has no sign-in, so no QCoins, DP-79).

### Continuous run: backend of Phases 8–10 without Firebase (paused after 9b, restarted 2026-12-05 after Phase 8)
Jackkie, 2026-12-03: build what does not need Firebase or the phone first, as one continuous run (CLAUDE.md "Continuous run").
Order: **8b** Identity (fake token verifier; the `firebase-admin` adapter written but off, `AUTH_MODE=demo` stays the default) → **8c** Username → **9a** QCoins domain → **9b** QCoins persistence + earning → **9c** QCoins API → **10a + 10b** Social domain, persistence, queries, API.
Stops after 10b, or earlier for anything irreversible or destructive, or tests that can't be made green. Left for later (Firebase or the phone): 8a, 8d, 8e, 9d, 10c.

**Paused 2026-12-05 by Jackkie after 9b** (`phase-9b`), to set up Firebase first. Checkpoint 8.0 and slice 8a done 2026-12-05. Not built yet from this run: 9c, 10a + 10b. They resume only when Jackkie restarts the run; until then the normal rule applies (stop at each checkpoint).

**Restarted 2026-12-05 by Jackkie ("go")**, after Phase 8 was finished (`phase-8`). Left in this run: **9c → 10a → 10b**; it stops after 10b. 9d and 10c (the phone) come after, with their checkpoints.

### Phase 8.0 — Gate: finish the model and the designs (S, docs only)
Nothing in Phase 8 is built until these are settled.
- ~~**Wording** (Q-46)~~ done 2026-12-03: W1..W24 in the context files.
- ~~**Glossary**~~ done 2026-12-03: QCoin, Check-in, Invite list, Follow, Feed, Username, Profile confirmed.
- **ADR-020 QCoins design** (accepted 2026-12-03): where QCoins live (inside Daily Practice, or a new context that reacts to its events); the aggregates, for example a `QCoinWallet` per user with a ledger of earnings and spendings, and how unfrozen days reach the streak computation (DP-69's "computed, nothing stored" now needs the paid 🧊 days); how earnings react to `DailySessionFinished` through the outbox (once per user and day, idempotent); the check-in command (DP-80); Unfreeze as one command and one transaction (DP-78, DP-84).
- **ADR-021 Social design** (accepted 2026-12-03): aggregates (`Profile` with the username, `Follow`, `ActivityItem`); how the feed and profiles read streaks from Daily Practice (a public query, never its tables); username uniqueness in the database (lower-case unique index, SOC-04).

🔍 **Checkpoint 8.0**
- [x] Q-46 answered (W1..W24, 2026-12-03); Q-58 answered (DP-85).
- [x] Glossary terms confirmed (2026-12-03; Coin → QCoin, Daily login → Check-in).
- [x] ADR-020 and ADR-021 accepted (Jackkie, 2026-12-03).
- [x] Jackkie has a Firebase project with Email/Password sign-in turned on (`quizslayer-18072000`, 2026-12-05; steps in `docs/firebase-setup.md`).

### Phase 8 — Accounts with Firebase (M–L)
Rules: ID-01..ID-04, SOC-03, SOC-04, ADR-019. Until slice 8e the API keeps working for the demo user, so the installed app keeps working during the whole phase.

- **8a Firebase spike in Expo Go (S)** — like Phase O0: prove it on the iPhone before building on it. A throw-away screen in `apps/mobile` signs up, receives the verification email, signs in, survives an app restart (Firebase JS SDK with React Native persistence), signs out, and sends a reset-password email. Jackkie's steps, written in the slice: create the Firebase project, turn on Email/Password, copy the app config into `apps/mobile/.env`, create a service-account key for the API and keep it outside git. Check the free-plan limits and write them in ADR-019. → tag `phase-8a`, 🔍 Jackkie runs the spike on his phone. ✅ built 2026-12-05, all 7 checks passed on Jackkie's iPhone (`src/auth/firebase.ts`, Settings → Firebase spike, Firebase JS SDK 13.4; free-plan limits in ADR-019; setup in `docs/firebase-setup.md`). The service-account key (step 4) is still to do, before 8e.
- **8b Identity domain + API guard (M)** ✅ built 2026-12-03 (fake verifier; `firebase-admin` pinned to v13 because the Mac runs Node 20) — `packages/domain/src/identity`: `Invitation` (email, optional preset `userId` for ID-02), `User` (our `userId`, Firebase id, email). `packages/application`: `SignIn` (verified email on the invite list → existing or new `userId`; ID-03, ID-04), a `TokenVerifier` port. `apps/api`: Firebase implementation of `TokenVerifier` (`firebase-admin`), a fake for tests, a Nest guard, and `CurrentUser` reading the checked user. A switch `AUTH_MODE=demo|firebase` (default `demo`) keeps today's behaviour until 8e. Prisma: `users`, `invitations` (adds tables only). Errors: `EmailNotInvited` → 403, `EmailNotVerified` → 403, missing or bad token → 401. Tests: ID-01..ID-04 by rule ID, e2e with the fake verifier. → tag `phase-8b`
- **8c Username (S–M)** ✅ built 2026-12-03 (`GET /me`, `POST /me/username`, `PATCH /me/username` with If-Match) — `Username` value object in the Social domain (SOC-04: characters, lower case, 3–30, dots); `Profile` aggregate; `ChooseUsername` / `ChangeUsername` use cases (unique, old name freed); a lower-case unique index. `GET /me` says whether a username is still needed. Tests SOC-03, SOC-04. → tag `phase-8c`
- **8d Mobile sign-in flow (M)** ✅ built 2026-12-05, Jackkie tried sign-up, sign-in, sign-out and the links on the iPhone (Q-66 changes) (texts W25..W29, ID-05, ID-06 from Q-62..Q-65; the 8a spike screen is removed) — screens: Sign in, Sign up, "Check your inbox" with Resend and "I've verified" (ID-04), Forgot password, Choose username (SOC-04), Sign out in Settings. The API client sends `Authorization: Bearer <token>` on every call and refreshes it. The 401 / 403 errors map to i18n texts (Q-46). The app shows only the sign-in screens without an account (ID-01). → tag `phase-8d`
- **8e Switch on, and Jackkie takes over the demo data (S)** ✅ done 2026-12-05 (backup `~/Backups/quizslayer/before-8e-20261205-1525.dump`; Jackkie's account linked to the demo user on his first sign-in; `AUTH_MODE=firebase` in `apps/api/.env`, key in `~/.secrets/`; no code change) — Jackkie's email goes on the invite list with the demo `userId` preset (ID-02); he signs in on the new app; the API is switched to `AUTH_MODE=firebase`. Before the switch: a database backup (`pg_dump`). After: all ~800 cards, tracks and streaks are his; a second test account (a friend's or a spare email) sees an empty app. → tag `phase-8e`
- **8f Open sign-up (S–M)** ✅ built 2026-12-05 (the `invitation` table dropped with Jackkie's OK, migration `20261205084949_drop_invitation`, backup `~/Backups/quizslayer/before-8f-drop-20261205-1549.dump`; e2e tests now pin `AUTH_MODE=demo`, because `apps/api/.env` says `firebase` since 8e) — ID-03 changed by Jackkie on 2026-12-05: anyone with the app can sign up, no invite list. `User.signUp` no longer refuses an email that is not on the list (a verified email gets a new `userId`); `EmailNotInvited`, the not-invited screen (W7) and the `Invitation` code go. The `invitation` table is only needed for ID-02, which 8e uses once; after Jackkie's account is linked, dropping the table is a migration that deletes data (one used row), so Claude asks before running it. Tests: ID-03 rewritten (a stranger's verified email → an empty account). → tag `phase-8f`

🔍 **Checkpoint 8**
- [x] On the iPhone (after 8f): sign up with a spare email → verify → choose a username → empty app. (Jackkie, 2026-12-05)
- [x] Jackkie's account shows all his old data (card count, tag count, streak as before). (8e, 2026-12-05)
- [x] Forgot password works end to end; the reset email arrives. (Jackkie, 2026-12-05; then asked for W33, a Sign in button after W4)
- [x] An old app build without a token gets 401 after the switch (expected; noted for friends). (checked with curl in 8e: `/me` without a token → 401)
- [x] `rules:coverage`: ID-01..ID-07, SOC-03, SOC-04 covered (ID-07 added after the checkpoint, Q-68). Tag `phase-8`.

### Phase 9 — QCoins, Freeze and Unfreeze (M–L)
Rules: DP-06 (changed), DP-72..DP-85; design ADR-020.

- **9a Domain (M)** ✅ built 2026-12-03 (`qcoins.ts`, `freeze.ts`, `qcoin-wallet.ts`; no wallet events, nothing listens) — constants X = 5, Y = 10, I = 2, U = 150 (DP-76, DP-81, DP-77). The wallet aggregate (name from ADR-020): earn the check-in once per user and day (DP-80), Y for the first finished set and I for each further set of the day, for the session's day (DP-75, DP-76, DP-85), never below 0. Streak: a gap of 1–2 missed days is frozen, 3+ resets (DP-72, DP-73); a started set is finished first (DP-83); the day of return is the last chance (DP-82); price = U × months rounded up × missed days, from the longest frozen streak (DP-77, DP-78, DP-84); one Unfreeze saves every frozen streak (DP-78); paid days count in the streak and in Best (DP-69) but are not finished days (DP-23). Every example in DP-72..DP-84 becomes a test. → tag `phase-9a`
- **9b Persistence + earning by events (M)** ✅ built 2026-12-03 (tables `qcoin_wallet`, `qcoin_ledger_entry`, `unfrozen_day`; handler `EarnQCoinsForFinishedSet`) — Prisma tables from ADR-020 (adds tables only). Earning reacts to `DailySessionFinished` through the outbox, idempotent (a repeat delivery earns nothing). Integration tests: crash between commit and delivery loses no QCoins; two deliveries earn once. → tag `phase-9b`
- **9c API (S–M)** ✅ built 2026-12-05 (`qcoin-commands.ts`: `CheckIn`, `Unfreeze`; `streak-days.ts`; Today gains `qcoins`, `frozen`, `overallFrozenStreak` and per track `frozenStreak`; best-streak gains `unfrozenDays` for the 🧊 in History) — `POST /qcoins/check-in` (DP-80; `X-Time-Zone`; a repeat that day returns +0), `GET /practice/today` gains the balance and the frozen state with its price (DP-84), `POST /practice/unfreeze` with the price the user saw (if it changed meanwhile → 409, the app reloads). Old app builds ignore the new fields (backward compatible). e2e tests. → tag `phase-9c`
- **9d Mobile (M)** — 🪙 balance in the Today header; check-in once a day on app open (remembered on the phone, the server decides); 🧊 streak and the Unfreeze banner, greyed when short, confirm before paying; 🧊 days in History (DP-84). → tag `phase-9d`

🔍 **Checkpoint 9**
- [ ] Scenarios on the phone with a test clock or test account: earn 5 + 10 + 2 in one day; miss 1 day → 🧊 + Unfreeze for the right price; miss 2 days → two prices; miss 3 → reset; a started set unfinished → "Finish yesterday's set" first, no Unfreeze yet.
- [ ] Real use for a week: QCoins add up as expected.
- [ ] `rules:coverage`: DP-72..DP-85 covered. Tag `phase-9`.

### Phase 10 — Social: follow, feed, profile (M)
Rules: SOC-01..SOC-11; design ADR-021.

- **10a Domain + persistence (M)** — `Follow` (one way, no approval, no follow of yourself, SOC-01, SOC-02), remove a follower, silent unfollow (SOC-09), `ActivityItem` "followed you" (SOC-07). Tables and indexes from ADR-021. Tests by rule ID. → tag `phase-10a`
- **10b Queries + API (M)** — username search; feed: followed users with their current overall streak, 🧊 when frozen, highest first (SOC-05, SOC-06); profile: overall streak + Best, active tracks with their streaks, removed tracks hidden (SOC-10, SOC-11); my followers and following with counts, only for me (SOC-08); activity list with unread state (SOC-07). Streaks come from a Daily Practice public query, never its tables. e2e tests. → tag `phase-10b`
- **10c Mobile (M)** — Feed screen, Search, Profile, my lists with [Remove] / [Unfollow], 🔔 Activity with a dot. → tag `phase-10c`

🔍 **Checkpoint 10**
- [ ] Two accounts on two phones (or one phone, signing in and out): follow, feed order, 🧊 shown, profile shows tracks, remove follower, unfollow silently, activity dot.
- [ ] A friend uses it for a week.
- [ ] `rules:coverage`: SOC-01..SOC-11 covered. Tag `phase-10`.

### Top risks
1. **Firebase in Expo Go** (sign-in kept after an app restart, the verification-email flow). Mitigation: slice 8a proves it on the iPhone first.
2. **Losing the demo data at the switch** (ID-02). Mitigation: `pg_dump` before 8e; the switch is a setting, so it can be turned back.
3. **Streaks stop being "computed, nothing stored"**: paid 🧊 days must enter `streakLength` and Best without breaking DP-19, DP-65 and DP-69. Mitigation: ADR-020 decides it; every existing streak test stays green.
4. **QCoins earned twice** by repeated outbox delivery. Mitigation: earnings keyed by user, day and reason; integration test.
5. **Older app builds** stop working at the switch (8e). Acceptable with a handful of users; friends are told to update.

---

## Decisions still needed for this plan
Phases 8–10: only the Firebase project (Checkpoint 8.0, last box). Earlier phases: none blocking.

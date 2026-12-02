# QuizSlayer offline — build plan (apps/offline)

Status (2026-12-02): **in progress, paused.** O0 done; O1 built and verified except Jackkie's phone smoke test (Checkpoint O1). ADR-015..ADR-018 accepted 2026-12-01. The O-* questions in `docs/domain/open-questions.md` still have provisional answers for Jackkie to confirm. **Resume from `docs/offline/README.md`.** Brief: `docs/offline/brief-2026-11-26.md`.
Sizes as in `docs/plan.md`: S = a sitting, M = a few sittings, L = a week or more of evenings.

Why a separate file: `docs/plan.md` tracks the online app and still has open checkpoints (4 and 6; whether O6 replaces them is open, see `docs/offline/README.md`). The offline app is a second track with its own phases; mixing them would make both harder to read. `docs/plan.md` points here.

## What "offline" means (Jackkie, 2026-11-28)
- **Shared logic.** The business rules and use cases move to `packages/domain` and `packages/application`; the API and the offline app both run them (ADR-015).
- **Own storage.** The offline app has its own SQLite wrapper in `apps/offline/src/infrastructure/sqlite/`. It is written for this app only: not a package, not tested against Prisma.
- **Data fork.** Postgres is used once, to bring Jackkie's data to the phone (O6). After that the phone is the only copy; nothing syncs (O-06).

```
apps/mobile  → HTTP → apps/api (Nest) → Prisma*Repository ─→ Postgres
apps/offline ─────────────────────────→ Sqlite*Repository ─→ SQLite file   (apps/offline only)
                both run packages/domain + packages/application
```

```
O0 Hermes + unzip check ─► O1 Move logic → packages/ ─► O2 SQLite wrapper (apps/offline)
                                                                 │
   O6 Real data ◄─ O5 Import cards + quiz sets with audio ◄─ O4 Screens ◄─ O3 Backup format
```

Jackkie's daily routine (2026-11-28), all offline: create / edit / delete cards and tags; import new cards (IMPORT-01..04) and HSK / TOEIC quiz sets with audio (ADR-018); study cards and do the daily sets.

Rules for every slice (CLAUDE.md): one slice = one commit on a branch, PR to main. Before the commit: tests, lint, `tsc`, `rules:coverage` pass, plus `test:int` and `test:e2e` while the API is touched (O1, O3.3); `/ddd-review` on the staged diff. Phase O1 changes no behaviour: no test is edited except its imports.


## Progress (update with every slice)
Where the work stands; the next unticked box is where to resume. 🔍 = Jackkie's checkpoint: work stops there until he ticks it.

- [x] **O0 Hermes + unzip check** — branch `offline/o0-self-check`
  - [x] O0.1 Scaffold `apps/offline` + Self-check screen; checks pass in Node (jest), iOS bundle builds
  - [x] 🔍 Checkpoint O0: every check ✓ on the iPhone in Expo Go (Jackkie, 2026-12-01: 15 / 15 ✓)
- [ ] **O1 Move logic → packages/** — branch `offline/o1-packages`
  - [x] O1.1 Workspace · [x] O1.2 IdGenerator · [x] O1.3 Nest-free use cases · [x] O1.4 Card Library domain · [x] O1.5 QB + DP domain · [x] O1.6 Shared ports + Card Library application · [x] O1.7 QB + DP application · [x] O1.8 Clean-up
  - [ ] 🔍 Checkpoint O1
- [ ] **O2 SQLite wrapper**
  - [ ] O2.1 Driver, schema, runner, queue · [ ] O2.2 Card Library repositories · [ ] O2.3 Card Library queries · [ ] O2.4 QB + DP · [ ] O2.5 Outbox · [ ] O2.6 Headless core
  - [ ] 🔍 Checkpoint O2
- [ ] **O3 Backup** — [ ] O3.1 Format · [ ] O3.2 SQLite export/import · [ ] O3.3 Postgres exporter · [ ] 🔍 Checkpoint O3
- [ ] **O4 Screens** — [ ] O4.1 Composition root · [ ] O4.2 Card Library · [ ] O4.3 Daily Practice · [ ] O4.4 Backup · [ ] 🔍 Checkpoint O4
- [ ] **O5 Imports** (needs QI-01..08, IC-01..03 answered) — [ ] O5.1 ImportCards · [ ] O5.2 Import cards screen · [ ] O5.3 `/quizlet-import --out` · [ ] O5.4 Unzip + media · [ ] O5.5 Import quiz set screen · [ ] O5.6 Sample TOEIC set · [ ] 🔍 Checkpoint O5
- [ ] **O6 Real data** — [ ] export → import on the iPhone · [ ] 🔍 Checkpoint O6 (a week of use)

Gate before O1: ADR-015..ADR-018 accepted (Jackkie, 2026-12-01 ✓). O0 needs no rule and no ADR: it only tests the phone.

---

## Phase O0 — Hermes check (S)
The domain has only ever run on Node. Before moving anything, prove the JS features it relies on work on the phone's engine (Hermes, Expo Go, SDK 58).
- Scaffold `apps/offline` (Expo SDK 58, Expo Router, same versions as `apps/mobile`), with its own `CLAUDE.md` (draft, matching ADR-015).
- One dev screen "Self-check" that runs and shows ✓ / ✗ for:
  - `'Café'.normalize('NFC')` (CARD-05, TAG-01, DP-46, ADR-003)
  - the TAG-01 regexes with Unicode property escapes (`\p{L}`, `\p{Nd}`, flag `u`) on `động vật`, `学生`, `٣`, `①`
  - code point length after NFC (CARD-02 counts)
  - `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })` and an unknown zone throwing (`LocalDate`, `InvalidTimeZone`)
  - `Intl.DateTimeFormat().resolvedOptions().timeZone` returns an IANA name
  - `Intl.Collator('und', { sensitivity: 'base' })` order of `Animals, apple, động vật, dog` (READ-04)
  - `Crypto.randomUUID()` (expo-crypto), and open / write / read an `expo-sqlite` database
  - ADR-018: unzip a 100 MB ZIP (one MP3 of 40 MB inside) with `fflate` in streaming mode through `expo-file-system` `FileHandle`, memory staying flat; play the unzipped MP3 with `expo-audio` from a file URI
- The test vectors are copied from the domain tests, not imported (the domain has not moved yet).

🔍 **Checkpoint O0**
- [x] Every check is ✓ on Jackkie's iPhone in Expo Go (2026-12-01: 15 / 15).
- [x] Any ✗ gets a fix plan (a polyfill or a different API) written into ADR-015 before O1 starts.

---

## Phase O1 — Move the logic into packages (M)
No behaviour change. The API is the proof: its unit, integration and e2e tests pass unchanged after every slice.
- **O1.1 Workspace (S)** — `packages/domain`, `packages/application` (empty), TypeScript project references, Jest, ESLint guards from ADR-015 (proved like Checkpoint 0: add a forbidden import, lint fails, remove it). `rules:coverage` scans `packages/*` and `apps/offline` tests too. `apps/api` depends on both packages.
  - *Setup (decided in O1.1, ADR-015 "Consequences")*: each package builds with `tsc -b tsconfig.build.json --force` (CommonJS, `nodenext`) to `dist/`. Its `exports` map `.` and `./*` to `dist/` for Node and to `src/*.ts` under the `react-native` condition for Metro. For type checks, lint and Jest, the API and `packages/application` read the packages' **source** through `tsconfig.json` `paths` and Jest `moduleNameMapper`, so no build is needed while developing. Only `nest build` (`tsconfig.build.json`, `paths` emptied) reads `dist/`, and the API's `build` / `start*` scripts build the packages first. Import guards live in `packages/eslint-guards.mjs`: Node built-ins are matched by exact name, because as patterns `domain` and `events` would also match paths like `@quizslayer/domain/...` and `./events`. `--force` because `tsc -b` decides "up to date" by file times, and `git mv` keeps a moved file's old time, so a move was not rebuilt (found in O1.4). The pre-commit hook checks `packages/` and re-checks the API and the offline app when `packages/` changes.
- **O1.2 IdGenerator (S)** — new port `IdGenerator` in `shared/application`; `NodeIdGenerator` (`node:crypto`) in `apps/api`; the 5 `randomUUID` calls go through it (`create-card`, `card-tags`, `track-commands`, `start-daily-session`, `import-quiz-set`). Still inside `apps/api`.
- **O1.3 Nest-free use cases (M)** — remove `@Injectable` / `@Inject` from the 23 use cases; factory providers with the `useCase(Class, [deps])` helper in each `*.module.ts`. Still inside `apps/api`. A module test checks every use case resolves.
- **O1.4 Move Card Library domain (S)** — `git mv apps/api/src/card-library/domain → packages/domain/src/card-library`, with its tests. Imports updated, nothing else.
- **O1.5 Move Question Bank and Daily Practice domain (S)** — the same for both.
- **O1.6 Move shared ports + Card Library application (M)** — `shared/application` (Clock, IdGenerator, TransactionRunner, Outbox, EventPublisher, TransactionConflict) and `card-library/application` with their tests. Tokens move to `apps/api`.
- **O1.7 Move Question Bank and Daily Practice application (M)** — including the query interfaces, views and application errors.
- **O1.8 Clean-up (S)** — remove the now-empty folders and the old `apps/api/src/**/domain/**` guard; docs: CLAUDE.md sections listed in ADR-015 (only after ADR-015 is accepted).

🔍 **Checkpoint O1**
- [x] `apps/api/src` has no `domain/` or `application/` folders; `api/`, `infrastructure/` and modules only.
- [x] `packages/domain` has no dependencies; `packages/application` depends only on it.
- [x] API: unit, `test:int`, `test:e2e` green; `rules:coverage` shows the same numbers as before the move.
- [ ] `apps/mobile` works against the API with no change (smoke: Checkpoint 3 scenario + one daily set).
- [ ] Tag `offline-o1`.

---

## Phase O2 — The SQLite wrapper, in apps/offline only (L)
`apps/offline/src/infrastructure/sqlite/` (ADR-016, ADR-017). It implements the domain repository interfaces and the application query interfaces, nothing more.
- **How SQLite runs where** — the wrapper talks to a small `SqlDriver` interface: `exec(sql)`, `run(sql, params)`, `get(sql, params)`, `all(sql, params)`, all async.
  - On the phone: `ExpoSqliteDriver` over `expo-sqlite`'s async API.
  - In Jest (Node, `apps/offline` tests): `BetterSqliteDriver` over `better-sqlite3`, an in-memory database per test. Dev dependency of `apps/offline` only; added to `onlyBuiltDependencies` in `pnpm-workspace.yaml`. Same SQLite dialect, so the same SQL runs on both.
  - The wrapper's tests use a plain Node Jest project (not jest-expo), because they need no React Native.
- **Tests** — written against the domain interfaces, named by rule ID (`READ-01: ...`, `TAG-10: ...`) so `rules:coverage` counts them. They run on SQLite only; the API keeps its own Prisma integration tests unchanged. Expected results for search and A–Z order are the ones the API gives today (vectors copied into the tests).
- **O2.1 Driver, schema, runner, queue (M)** — `SqlDriver`, both drivers, migrations with `user_version`, `SqliteTransactionRunner`, `CoreQueue` with the "no query outside a job" guard (ADR-017). Tests: nested run joins, rollback, guard.
- **O2.2 Card Library repositories (M)** — cards, tags, card tags, folded search columns. Tests for READ-01, TAG-03, TAG-10 (rollback), TRASH-04, TRASH-06, CARD-08, TAG-16 versions.
- **O2.3 Card Library queries (M)** — list / search / Trash / tag lists with READ-02..06, TRASH-12 paging; accent-insensitive search (`động vật`, `Đà Nẵng`) and A–Z order (`Animals / apple / dog`).
- **O2.4 Question Bank + Daily Practice repositories and queries (M)** — quiz sets, pools (QB-10), tracks, sessions (JSON snapshot), progress, notes, history, best streak inputs. Tests for DP-01 unique, DP-15, DP-26, DP-39 inputs, DP-43, DP-50.
- **O2.5 Outbox (M)** — `SqliteOutbox`, handler registry, drain job; tests for the ADR-014 list (stored with the answer, crash before delivery, rollback, double delivery, failing handler with backoff not blocking newer ones, older event ignored).
- **O2.6 Headless core (M)** — `composeCore(driver, clock, ids)` in `apps/offline/src/core/` (no React Native imports): builds every use case on SQLite. Scenario tests in Node: Checkpoint 3 (create, merge, trash, restore) and "a day of practice" (add track → start → answer all → streak 1 → next day mistake due first).

🔍 **Checkpoint O2**
- [ ] Every SQLite test passes; `rules:coverage` lists them.
- [ ] The two scenarios pass on the headless core.
- [ ] No `@prisma` or `@nestjs` import anywhere in `apps/offline`; `expo-sqlite` only in the driver file (lint).
- [ ] Jackkie reads the "Postgres-only behaviour" table in ADR-017 and agrees each replacement.
- [ ] Tag `offline-o2`.

---

## Phase O3 — Backup format, export and import (M)
ADR-016.
- **O3.1 Format (S)** — a ZIP holding `backup.json` and `media/` (ADR-016, ADR-018); `docs/backup-format.md` (the v1 field list, value formats, ordering, ownership rules) and a golden file `docs/backup-format.example.json` (every table filled: trashed cards, a closed set, a note, an undelivered event). The TypeScript types + validator live in `apps/offline/src/infrastructure/sqlite/backup/`.
- **O3.2 SQLite export and import (M)** — deterministic exporter, validating importer (one transaction, all or nothing; media through staging, ADR-018), upgrade hook per `formatVersion`. Media files compared by SHA-256 in the round trip. Tests: import the golden file → export → byte-identical to the golden file; a broken file (bad enum, foreign user id, missing reference, wrong count) changes nothing; an undelivered `QuizAnswered` is applied after import.
- **O3.3 One-time Postgres exporter (M)** — `PrismaBackupExporter` in `apps/api` infrastructure and `pnpm --filter @quizslayer/api backup:export --out <file>`. It writes the format with its own small types (the API never imports `apps/offline`). Integration test: seed Postgres with the golden file's data → export → byte-identical to the golden file. Together with O3.2 this proves Postgres → file → SQLite → file loses nothing.

🔍 **Checkpoint O3**
- [ ] Both golden-file tests pass.
- [ ] Jackkie runs `backup:export` on his real database and reads the counts line; it matches the counts in Postgres (one `count(*)` per table, written in the PR).
- [ ] Tag `offline-o3`.

---

## Phase O4 — apps/offline screens (L)
- **Screens: copied once from `apps/mobile`** (O-11). `apps/mobile/src` is ~5,500 lines; `src/api/` (fetch client, types, hooks) is ~830 of them. The copy keeps every screen and replaces `src/api/` with a local version: same function names and return types, calling the core instead of `fetch`. After the copy the two apps go their own way; no shared `packages/ui`.
- **TanStack Query stays** as the screen-side cache: `listActiveCards(filter)` → `core.run((uc) => uc.listActiveCards.execute({ userId, ...filter }))`. Infinite lists, focus refetch, pull to refresh and invalidation keep working.
- Errors carry the same `code` the API sends, so the `errors.<Code>` i18n mapping works as is. `If-Match` becomes a `version` field; `X-Time-Zone` becomes the `timeZone` input, read from `Intl` on every call.
- Texts that mention another device get device-free wording in this app (O-10).

Slices:
- **O4.1 Composition root (M)** — open the database, run migrations, `composeCore` with `ExpoSqliteDriver`, `systemClock`, `expo-crypto` ids, the local user id; drain the outbox at start and on foreground (ADR-017). A loading screen while it starts.
- **O4.2 Card Library screens (M)** — Cards, Tags, Trash, Study, Settings; local `src/api/` for them.
- **O4.3 Daily Practice screens (M)** — Today, quiz, result, History, Tracks; Save as card through the local `CreateCard`; audio and images from `media:` references (ADR-018), "Audio not available" when neither the file nor the URL loads.
- **O4.4 Backup screens (M)** — Settings → Backup: counts on the phone, "Last backup: 12 days ago", Export (share sheet), Import (document picker, replace after a confirm with both counts); an empty app's first screen offers "Import backup" and "Start empty" (O-01, O-02, O-08, O-09).

🔍 **Checkpoint O4**
- [ ] On the iPhone in Expo Go, airplane mode on: the Checkpoint 3 scenario and a full daily set work.
- [ ] Kill the app right after answering a quiz; reopen; the mistake shows as due on its day (outbox drained at start).
- [ ] Export, delete the app, reinstall, import: everything is back (counts equal).
- [ ] No business rule in `apps/offline` screens or `src/api/` (spot-check).
- [ ] Tag `offline-o4`.

---

## Phase O5 — Import cards and quiz sets with audio (M–L)
Part of v1: without it no new content reaches the phone. Rules: IMPORT-01..04 (confirmed), QI-01..QI-08 and IC-01..IC-03 (asked before O5 starts). Design: ADR-018.
- **O5.1 `ImportCards` use case (S)** — in `packages/application/card-library`: calls `createCard` once per card (IMPORT-01), collects the invalid ones with their reason (IMPORT-02), and a query "which of these tags already have cards, and how many" for the question of IMPORT-03. Tests by rule ID; runs on Prisma too, though only the offline app uses it.
- **O5.2 Import cards screen (S)** — Settings → Import cards: pick a JSON file, ask IMPORT-03's question when needed, progress "120 / 500", result with the copyable list (IMPORT-02).
- **O5.3 `/quizlet-import --out` (S)** — the Mac dev tool writes `cards.json` in IMPORT-01's format instead of calling the API. AirDrop or Files brings it to the phone.
- **O5.4 Unzip and media storage (M)** — streaming unzip into staging, checks, rename, start-up clean-up (ADR-018). Tests in Node with a generated ZIP.
- **O5.5 Import quiz set screen (M)** — Settings → Import quiz set: pick a `.zip` or `.json`, run `ImportQuizSet` on SQLite with `media:` references; re-import, bad files and missing media as QI-01..QI-03 decide; progress while unzipping.
- **O5.6 Sample TOEIC set (S)** — an original sample (not official material, B-21) with a reading group and an audio group with a short generated MP3, to test the whole path.

🔍 **Checkpoint O5**
- [ ] Airplane mode: import a Quizlet `cards.json`; 2 invalid cards listed, the rest in the Cards list.
- [ ] Airplane mode: import the sample TOEIC ZIP; add a track; the daily set plays the audio; History plays it again the next day.
- [ ] Kill the app during a quiz set import; reopen; no half set, no leftover files.
- [ ] Export a backup with media, delete the app, reinstall, import: the audio plays.
- [ ] Tag `offline-o5`.

---

## Phase O6 — Move the real data, once (S)
- Jackkie exports from Postgres (`backup:export`), puts the file on the iPhone (AirDrop or Files), opens the offline app, imports.
- Compare the counts line with Settings → Backup; spot-check 5 cards, a trashed card, a note, today's streak and the best streak.
- Keep the file and a `pg_dump` until a week of offline use has passed. From then on Postgres is not Jackkie's data (O-06).

🔍 **Checkpoint O6**
- [ ] Counts match; streaks and best streaks show what `apps/mobile` showed the day before.
- [ ] A week of real use offline, including one card import and one quiz set import. Friction goes into `open-questions.md` or `backlog.md`.
- [ ] Tag `offline-v1`.

---

## Daily Practice offline: does every rule still hold?
Checked rule by rule against `daily-practice.md` and ADR-013. Nothing in the domain depends on the server; these did, through the server or Postgres:

| Rule / behaviour | What the server gave | Offline | Answer |
|---|---|---|---|
| DP-05 "today" | server clock + the phone's timezone; ADR-013: "limits the date to ±14 hours of real time" | the phone's clock + timezone; changing the phone's clock moves "today" | trust the phone clock (O-03) |
| DP-05 / ADR-013 `X-Time-Zone` fallback (older apps) | session's zone when the header is missing | not needed: the app always passes its zone | — |
| `InvalidTimeZone` | header missing or unknown | `Intl` on Hermes always gives a zone; checked in O0 | — |
| DP-01 one session per track and day | unique index + resume on a lost race | unique index kept; no race | — |
| DP-39 a quiz once per day across tracks | advisory lock per user | one queue (ADR-017) | — |
| DP-03 / `QuizAlreadyAnswered`, `PracticeChanged` | versions; two devices | versions kept; one device | — |
| DP-33 / DP-37 QuizProgress via `QuizAnswered` | outbox + 5 s relay | outbox + drain after each command, at start, on foreground | faster than the server |
| DP-30 due mistakes first at Start | correct after the relay ran | correct: the drain runs before the next command | — |
| DP-19 / DP-65 / DP-69 streaks, best streak | computed from `daily_session` rows | the same rows, imported | — |
| DP-52 / DP-63 finish yesterday's set | phone zone at answer time | same | — |
| DP-10 / DP-40 / DP-64 Save as card | Card Library `CreateCard` | the same use case, locally | — |
| DP-51 `QuestionsDeleted` | raised by a re-import on the server | raised by a re-import on the phone, if QI-01 keeps "update in place" | O5 (QI-01) |
| DP-07 / DP-25 image and audio questions | URLs served from the network | media files on the phone, imported with the quiz set; replay any number of times (DP-25) | ADR-018 |
| QB-10 pool = System + own | `owner_user_id` NULL / user | the same, imported | — |
| CONFLICT-01 texts ("changed on another device") | two devices | one device | device-free wording (O-10) |

---

## Top risks
1. **Hermes and Expo Go limits**: the domain's JS features, or streaming unzip of a large ZIP, fail on the phone. Mitigation: O0 checks both before any move.
   Details: **Hermes differs from Node** for `normalize`, Unicode regexes, `Intl` time zones or collation, and a rule breaks only on the phone. Mitigation: Phase O0 before any move; O4's checkpoint repeats the scenarios on the device.
2. **Postgres-only reads redone in SQLite behave differently** (accent-insensitive search, A–Z order, Unicode `lower`, arrays, dates). Mitigation: SQLite tests use the results the API gives today as expected values.
3. **Data loss: the phone is the only copy** (and media makes backups large, ~40 MB per TOEIC test). No server, no sync; a lost phone loses everything since the last export. Mitigation: golden-file round-trip tests, all-or-nothing import, "Last backup: N days ago" in Settings, the Postgres dump kept for a week after O5.

Also watched: the move (O1) breaking the API — small, behaviour-free commits; large backup files on the phone (~11 MB a year, ADR-016).

## Decisions needed before coding starts
- ~~ADR-015..ADR-018: accept, change or reject.~~ Accepted 2026-12-01.
- Confirm or change the provisional answers to O-01..O-11.
- Before O5: answer QI-01..QI-08 and IC-01..IC-03 (`open-questions.md`).

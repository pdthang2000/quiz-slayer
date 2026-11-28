# QuizSlayer offline — build plan (apps/offline)

Status (2026-11-28): **planned, not started.** Waiting for Jackkie's review of ADR-015, ADR-016, ADR-017 and the O-* questions in `docs/domain/open-questions.md`. Brief: `docs/briefs/2026-11-26-offline-app.md`.
Sizes as in `docs/plan.md`: S = a sitting, M = a few sittings, L = a week or more of evenings.

Why a separate file: `docs/plan.md` tracks the online app and still has open checkpoints (4 and 6, a week of real use each). The offline work is a second track with its own phases and checkpoints that runs next to it; mixing them would make both harder to read. `docs/plan.md` points here.

```
apps/mobile  → HTTP → apps/api (Nest) → PrismaCardRepository  → Postgres
apps/offline ───────────────────────→ SqliteCardRepository  → SQLite file
                both call the same packages/domain + packages/application
```

```
O0 Hermes check ─► O1 Move (domain, use cases → packages/) ─► O2 SQLite adapters + contract tests
                                                                        │
                           O5 Migrate real data ◄─ O4 apps/offline ◄─ O3 Backup format
```

Rules for every slice (CLAUDE.md): one slice = one commit on a branch, PR to main. Before the commit: `pnpm -r test`, `test:int`, `test:e2e`, lint, `tsc`, `rules:coverage` pass; `/ddd-review` on the staged diff. Phase O1 changes no behaviour: no test is edited except its imports.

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
- The test vectors are copied from the domain tests, not imported (the domain has not moved yet).

🔍 **Checkpoint O0**
- [ ] Every check is ✓ on Jackkie's iPhone in Expo Go. (Android APK later, before friends use it.)
- [ ] Any ✗ gets a fix plan (a polyfill or a different API) written into ADR-015 before O1 starts.

---

## Phase O1 — Move the domain and use cases into packages (M)
No behaviour change. The API is the proof: its unit, integration and e2e tests pass unchanged after every slice.
- **O1.1 Workspace (S)** — `packages/domain`, `packages/application` (empty), TypeScript project references, Jest, ESLint guards from ADR-015 (proved like Checkpoint 0: add a forbidden import, lint fails, remove it). `rules:coverage` scans `packages/*/src/**` tests too. `apps/api` depends on both.
- **O1.2 IdGenerator (S)** — new port `IdGenerator` in `shared/application`; `NodeIdGenerator` (`node:crypto`) in `apps/api`; the 5 `randomUUID` calls go through it (`create-card`, `card-tags`, `track-commands`, `start-daily-session`, `import-quiz-set`). Still inside `apps/api`.
- **O1.3 Nest-free use cases (M)** — remove `@Injectable` / `@Inject` from the 23 use cases; factory providers with the `useCase(Class, [deps])` helper in each `*.module.ts`. Still inside `apps/api`. A module test checks every use case resolves.
- **O1.4 Move Card Library domain (S)** — `git mv apps/api/src/card-library/domain → packages/domain/src/card-library`, with its tests. Imports updated, nothing else.
- **O1.5 Move Question Bank and Daily Practice domain (S)** — the same for both.
- **O1.6 Move shared ports + Card Library application (M)** — `shared/application` (Clock, IdGenerator, TransactionRunner, Outbox, EventPublisher, TransactionConflict) and `card-library/application` with their tests. Tokens move to `apps/api`.
- **O1.7 Move Question Bank and Daily Practice application (M)** — including the query interfaces, views and application errors.
- **O1.8 Clean-up (S)** — remove the now-empty folders and the old `apps/api/src/**/domain/**` guard; docs: CLAUDE.md sections listed in ADR-015 (only after ADR-015 is accepted).

🔍 **Checkpoint O1**
- [ ] `apps/api/src` has no `domain/` or `application/` folders; `api/`, `infrastructure/` and modules only.
- [ ] `packages/domain` has no dependencies; `packages/application` depends only on it (check `package.json`s and lint).
- [ ] API: unit, `test:int`, `test:e2e` green; `rules:coverage` shows the same numbers as before the move.
- [ ] `apps/mobile` works against the API with no change (smoke: Checkpoint 3 scenario + one daily set).
- [ ] Tag `offline-o1`.

---

## Phase O2 — SQLite adapters and contract tests (L)
`packages/sqlite` (ADR-016, ADR-017) and `packages/contract-tests`.
- **How SQLite runs where** — the adapters talk to a small `SqlDriver` interface: `exec(sql)`, `run(sql, params)`, `get(sql, params)`, `all(sql, params)`, all async.
  - Jest in Node: `BetterSqliteDriver` over `better-sqlite3` (in-memory database per test). Dev dependency of `packages/sqlite` only; added to `onlyBuiltDependencies` in `pnpm-workspace.yaml`.
  - Phone: `ExpoSqliteDriver` over `expo-sqlite`'s async API, in `apps/offline`.
  - The same SQL runs on both (both are SQLite 3.4x). A small driver test in `apps/offline` (jest-expo) checks the expo driver against the same mini-suite with a mock; the real check is O4's on-device run.
- **Contract tests** — `packages/contract-tests` exports suites written against the domain repository interfaces and the application query interfaces, e.g. `cardRepositoryContract(makeHarness)`. A harness gives repositories, queries, a `TransactionRunner`, a fixed clock and `reset()`.
  - Prisma harness: `apps/api/test/int/contracts.int-spec.ts` (real Postgres, as today's integration tests).
  - SQLite harness: `packages/sqlite/test/contracts.spec.ts` (better-sqlite3).
  - Test names start with rule IDs (`READ-01: ...`, `TAG-03: ...`, `TAG-10: ...`), so both runs count in `rules:coverage`. Existing Prisma integration tests that check a rule move into the suites, so a rule is written once and run twice.
- **O2.1 Driver, schema, runner, queue (M)** — `SqlDriver`, `BetterSqliteDriver`, migrations with `user_version`, `SqliteTransactionRunner`, `CoreQueue` with the "no query outside a job" guard (ADR-017). Tests: nested run joins, rollback, guard.
- **O2.2 Card Library repositories (M)** — cards, tags, card tags, folded search columns. Contract suite for READ-01, TAG-03, TAG-10 (rollback), TRASH-04, TRASH-06, CARD-08, TAG-16 versions; run against Prisma first (must pass unchanged), then SQLite.
- **O2.3 Card Library queries (M)** — list / search / Trash / tag lists with READ-02..06, TRASH-12 paging. Contract vectors for accent-insensitive search and A–Z order taken from what Postgres returns today (`động vật`, `Đà Nẵng`, `Animals / apple / dog`).
- **O2.4 Question Bank + Daily Practice repositories and queries (M)** — quiz sets, pools (QB-10), tracks, sessions (JSON snapshot), progress, notes, history, best streak inputs. Contract suites for DP-01 unique, DP-15, DP-26, DP-39 inputs, DP-43, DP-50.
- **O2.5 SQLite outbox (M)** — `SqliteOutbox`, handler registry, drain job; tests for the ADR-014 list (stored with the answer, crash before delivery, rollback, double delivery, failing handler with backoff not blocking newer ones, older event ignored).
- **O2.6 Headless offline core (M)** — `composeCore(driver, clock, ids)` in `packages/sqlite` (no Expo): builds every use case on SQLite. Scenario tests in Node: Checkpoint 3 (create, merge, trash, restore) and "a day of practice" (add track → start → answer all → streak 1 → next day mistake due first).

🔍 **Checkpoint O2**
- [ ] Every contract suite passes on Prisma and on SQLite; `rules:coverage` lists both.
- [ ] The two scenarios pass on the headless core.
- [ ] No `@prisma`, `@nestjs`, `expo*` or `node:*` import in `packages/sqlite` (lint).
- [ ] Jackkie reads the "Postgres-only behaviour" table in ADR-017 and agrees each replacement.
- [ ] Tag `offline-o2`.

---

## Phase O3 — Backup format, export and import (M)
ADR-016.
- **O3.1 Format (S)** — `docs/backup-format.md` (the v1 field list, value formats, ordering, ownership rules) and its TypeScript types + validator in `packages/sqlite/backup/format.ts` (pure: also used by the API exporter).
- **O3.2 SQLite export and import (M)** — deterministic exporter, validating importer (one transaction, all or nothing), upgrade hook per `formatVersion`. Tests: round trip SQLite → file → empty SQLite → file is byte-identical; a broken file (bad enum, foreign user id, missing reference, wrong count) changes nothing; undelivered `QuizAnswered` is applied after import.
- **O3.3 Postgres exporter (M)** — `PrismaBackupExporter` in `apps/api` infrastructure and `pnpm --filter @quizslayer/api backup:export --out <file>`. Integration test (real Postgres, seeded with every table, trashed cards, a closed set, a note, an undelivered event): Postgres → file A → import into SQLite (better-sqlite3) → export → file B; A and B are byte-identical.

🔍 **Checkpoint O3**
- [ ] Both round-trip tests pass.
- [ ] Jackkie runs `backup:export` on his real database and reads the counts line; it matches the counts in Postgres (one SQL `count(*)` per table, written in the PR).
- [ ] Tag `offline-o3`.

---

## Phase O4 — apps/offline screens (L)

### Reuse or copy the `apps/mobile` screens
`apps/mobile/src` is ~5,500 lines; `src/api/` (fetch client, types, hooks) is ~830 of them. Every screen reads data through `src/api/` functions and TanStack Query hooks.

| Option | Work now | Work later | Touches `apps/mobile`? |
|---|---|---|---|
| **A. Copy** `apps/mobile/src` into `apps/offline/src`, replace only `src/api/` with a local adapter that keeps the same function names and return types | S–M: one new `src/api/`, screens nearly unchanged | every UI change twice (mobile and offline) | no |
| **B. `packages/ui`**: move the screens into a shared package that takes a data port (HTTP or local) | L: move ~4,700 lines, a data-port interface, Metro config for a shared RN package | each UI change once | yes: `apps/mobile` imports `packages/ui` |
| **C. Copy now, extract later** (A, then B when both apps are stable) | as A | one extraction, when worth it | not now |

**Recommended: C.** Brief decision 1 says `apps/mobile` stays untouched, which rules out B now. A copy whose only difference is `src/api/` keeps the later extraction mechanical. Asked as O-11.

### Data on the screens
- Keep **TanStack Query** as the screen-side cache; replace only the fetch client. Each `src/api/*.ts` function becomes a call into the local core: `listActiveCards(filter)` → `core.run((uc) => uc.listActiveCards.execute({ userId, ...filter }))`. `useInfiniteQuery`, focus refetch, pull to refresh and invalidation after a change keep working unchanged. (The brief suggested replacing TanStack Query too; keeping it is less screen change for the same result. Technical choice, noted for review.)
- Errors: domain and application errors carry the same `code` the API sends, so the copied `errors.<Code>` i18n mapping works as is. The HTTP-only parts (`If-Match` header, 428, network errors) go away; the version is passed as a field, as the use cases take it already.
- `X-Time-Zone` becomes the `timeZone` input, read from `Intl` on every call.

Slices:
- **O4.1 Composition root (M)** — open the database, run migrations, `composeCore` with `ExpoSqliteDriver`, `systemClock`, `expo-crypto` ids, the local user id; drain the outbox at start and on foreground (ADR-017). A loading screen while it starts.
- **O4.2 Card Library screens (M)** — copy Cards, Tags, Trash, Study, Settings; local `src/api/` for them.
- **O4.3 Daily Practice screens (M)** — copy Today, quiz, result, History, Tracks; local `src/api/practice.ts`; Save as card through the local `CreateCard`.
- **O4.4 Backup screens (M)** — Settings → Backup: Export (share sheet) and Import (document picker); first launch on an empty app offers Import (O-01, O-02, O-08, O-09).

🔍 **Checkpoint O4**
- [ ] On the iPhone in Expo Go, airplane mode on: the Checkpoint 3 scenario and a full daily set work.
- [ ] Kill the app right after answering a quiz; reopen; the mistake shows as due on its day (outbox drained at start).
- [ ] Export, delete the app, reinstall, import: everything is back (counts equal).
- [ ] No business rule in `apps/offline` (spot-check every screen and `src/api/`).
- [ ] Tag `offline-o4`.

---

## Phase O5 — Move the real data (S)
- Jackkie exports from Postgres (`backup:export`), puts the file on the iPhone (AirDrop or Files), opens the offline app, imports.
- Compare the counts line with the app's Settings → Backup counts; spot-check 5 cards, a trashed card, a note, today's streak and the best streak.
- Keep the file and a `pg_dump` of the database until a week of offline use has passed.

🔍 **Checkpoint O5**
- [ ] Counts match; streaks and best streaks show the same numbers as `apps/mobile` showed the day before.
- [ ] A week of real use offline. Friction goes into `open-questions.md` or `backlog.md`.
- [ ] Tag `offline-v1`.

---

## Daily Practice offline: does every rule still hold?
Checked rule by rule against `daily-practice.md` and ADR-013. Nothing in the domain depends on the server; these did, through the server or Postgres:

| Rule / behaviour | What the server gave | Offline | Status |
|---|---|---|---|
| DP-05 "today" | server clock + the phone's timezone; ADR-013: "limits the date to ±14 hours of real time" | the phone's clock + timezone. Changing the phone's clock moves "today" (streaks, DP-52 closing, DP-33 due days) | **ask: O-03** |
| DP-05 / ADR-013 `X-Time-Zone` fallback (older apps) | session's zone when the header is missing | not needed: the app always passes its zone | fine |
| `InvalidTimeZone` | header missing or unknown | `Intl` on Hermes always gives a zone; checked in O0 | fine if O0 ✓ |
| DP-01 one session per track and day | unique index + resume on a lost race | unique index kept; no race | fine |
| DP-39 a quiz once per day across tracks | advisory lock per user | one queue (ADR-017) | fine |
| DP-03 / `QuizAlreadyAnswered`, `PracticeChanged` | versions; two devices | versions kept; one device | fine |
| DP-33 / DP-37 QuizProgress via `QuizAnswered` | outbox + 5 s relay | outbox + drain after each command, at start, on foreground | fine, faster |
| DP-30 due mistakes first at Start | correct after the relay ran | correct: the drain runs before the next command | fine |
| DP-19 / DP-65 / DP-69 streaks, best streak | computed from `daily_session` rows | the same rows, imported | fine |
| DP-52 / DP-63 finish yesterday's set | phone zone at answer time | same | fine |
| DP-10 / DP-40 / DP-64 Save as card | calls Card Library `CreateCard` | the same use case, locally | fine |
| DP-51 `QuestionsDeleted` | raised by a re-import on the server | no import of quiz sets on the phone in v1 | depends on **O-05** |
| DP-07 / DP-25 image and audio questions | URLs served from the network | URLs need the network | **ask: O-04** |
| QB-10 pool = System + own | `owner_user_id` NULL / user | the same, imported | fine |
| CONFLICT-01 message texts ("changed on another device") | two devices | one device | **ask: O-10** |

---

## Top risks
1. **Hermes differs from Node** for `normalize`, Unicode regexes, `Intl` time zones or collation, and a rule breaks only on the phone. Mitigation: Phase O0 before any move; the headless core runs in Node, but the O4 checkpoint repeats the scenarios on the device.
2. **Postgres-only reads redone in SQLite drift** (accent-insensitive search, A–Z order, Unicode `lower`, arrays, dates). Mitigation: contract suites with vectors taken from Postgres; both adapters must pass the same tests.
3. **Data loss: the phone becomes the only copy.** No server, no sync; an import that replaces data or a lost phone loses everything since the last export. Mitigation: byte-identical round-trip tests, import is all or nothing, keep the Postgres dump, O-01 / O-02 decide replace and backup habits.

Also watched: the move (O1) breaking the API — kept small, behaviour-free, one commit each; large backup files on the phone (~11 MB a year, ADR-016).

## Decisions needed before coding starts
- ADR-015, ADR-016, ADR-017: accept, change or reject.
- O-01 … O-11 in `open-questions.md`. Blocking for O0–O3: none except ADR-015 and O-05/O-06 (they decide whether Postgres keeps changing after the migration). Blocking for O4: O-01, O-02, O-04, O-08, O-09, O-10, O-11.

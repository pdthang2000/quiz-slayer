# Brief: plan an offline, single-user QuizSlayer (apps/offline)

Stored 2026-11-28 as Jackkie gave it. The answer to this brief is `docs/plan-offline.md`, ADR-015, ADR-016 and ADR-017 (all proposed) and the O-* questions in `docs/domain/open-questions.md`.

You are planning only. Do not write production code. Output = ADR drafts + a new plan phase, then stop for Jackkie's review.

## Goal
A second Expo app, `apps/offline`, for one user (Jackkie), fully offline:
no server, no login, all data in a SQLite file on the phone.
The existing Nest API + `apps/mobile` keep working unchanged.

Example of the target:
```
apps/mobile  → HTTP → apps/api (Nest) → PrismaCardRepository  → Postgres
apps/offline ───────────────────────→ SqliteCardRepository  → SQLite file
                both call the same packages/domain + application use cases
```

## Decisions already made (Jackkie, 2026-11-26) — treat as confirmed
1. One monorepo. New app `apps/offline`; `apps/mobile` stays untouched.
2. Move the domain to `packages/domain` so both the API and the offline app import it. Do not copy it.
3. Build the SQLite adapter first. The Nest/Prisma adapter already exists and must stay green.
4. Offline v1 scope: Card Library (cards, tags, Trash), Daily Practice (daily 10), and export/import backup (one file).
5. Initial data = **everything** in the current Postgres DB (cards, tags, card–tag links, trash, quiz sets / quizzes / questions / quiz tags, tracks, daily sessions, quiz progress, streaks, question notes). It reaches the phone through a one-time export → the same backup format → "Import backup" on first launch.
6. Plan only. Jackkie reviews before any code.

## What I already found in the repo (verify, don't trust blindly)
- `apps/api/src/*/domain/` is already pure: no `@nestjs` or Prisma imports, ~2.4k lines.
- `application/` is not portable yet:
  - 23 use cases import `{ Inject, Injectable } from '@nestjs/common'`
  - 5 files use `randomUUID` from `node:crypto` (create-card, card-tags, track-commands, start-daily-session, import-quiz-set)
- Postgres-specific behaviour the SQLite side needs an answer for:
  - `FOR UPDATE` / raw SQL in prisma-tag.repository, prisma-practice.repositories, the queries files, and outbox-relay
  - ADR-008: AsyncLocalStorage transactions + deadlock/serialization retries
  - ADR-014: transactional outbox with a polling relay (QuizProgress depends on QuizAnswered)
  - Optimistic concurrency with versions / `If-Match` (CONFLICT-01)
- Prisma models: Card, Tag, CardTag, QuizSet, Quiz, Question, QuizTag, Track, DailySession, QuizProgress, QuestionNote, OutboxEvent.
- Written rules this work reverses or amends, so each needs an ADR (draft, Jackkie confirms):
  - ADR-006 + CLAUDE.md: "the app is UI only, no business rules"; "online-only in v1"
  - ADR-007 + CLAUDE.md: "packages/ never holds domain code"; "domain lives in apps/api"
  - ADR-008: transactions on SQLite
  - ADR-014: outbox on the phone
- Daily dev runs in Expo Go (ADR-012). Every native module must be one Expo Go ships (e.g. expo-sqlite, expo-file-system, expo-document-picker, expo-sharing). Check this, don't assume it.

## The plan must cover
1. **Package layout.** For example `packages/domain` (pure) and maybe `packages/application` (use cases + ports). Decide where use cases live and how Nest wires them without `@Injectable` on the classes (e.g. factory providers in `*.module.ts`). Update the ESLint `no-restricted-imports` guards to the new paths.
2. **New ports.** At least an `IdGenerator` (replaces `node:crypto`). Reuse the existing `Clock`, `TransactionRunner` and `Outbox` ports. List every port the application layer needs, and one implementation per runtime.
3. **The move as safe, small slices.** Move files without changing behaviour. After every slice, `pnpm test`, `test:int`, `test:e2e`, lint and `rules:coverage` all pass. One slice = one commit.
4. **SQLite adapters.** Repositories, query implementations, a transaction runner (no AsyncLocalStorage on the phone, so propose the mechanism), and the outbox (e.g. same-transaction outbox table, drained after commit and on app start; keep at-least-once + idempotent handlers). For each Postgres-only behaviour, say what replaces it or why it isn't needed with one user and one writer.
5. **Contract tests.** One shared repository test suite run against both Prisma and SQLite, so both adapters must pass the same rules. Say how SQLite runs under Jest in Node (e.g. better-sqlite3 behind the same small interface) versus expo-sqlite on the phone.
6. **Backup format.** Versioned JSON (or a SQLite file copy; compare both). Cover all tables in decision 5, including ids, versions, timestamps, trashed state and the owner/demo-user mapping. Export and import must round-trip with no loss.
7. **One-time migration.** A script in `apps/api` that exports the current Postgres data into that backup format. A test proves export → import → export gives the same file.
8. **apps/offline UI.** Reuse vs copy of `apps/mobile` screens (e.g. a `packages/ui`, or copy). Show the cost of each option and recommend one. Replace TanStack Query + the fetch client with calls to the local use cases.
9. **Daily 10 offline.** Confirm every Daily Practice rule (start session, answer, streak, QuizProgress via QuizAnswered) works with local time and no server. List any rule that silently depended on the server.
10. **Checkpoints.** Phases in the style of `docs/plan.md`, each with a 🔍 checkpoint list and sizes S/M/L.

## Rules (from CLAUDE.md, still apply)
- Read `docs/domain/glossary.md`, `context-map.md` and each `contexts/*.md` first.
- Don't invent business rules. Anything unclear goes into `docs/domain/open-questions.md` and gets asked, not guessed.
- New ADRs are `draft`/`proposed`. Only Jackkie confirms.
- Docs-only changes go straight to main. Code changes go on a branch + PR (there is no code in this task).

## Deliverables, then STOP
1. ADR drafts: shared domain package (amends 006/007), offline storage + backup format, SQLite transactions/outbox (amends 008/014).
2. A new phase in `docs/plan.md` (or `docs/plan-offline.md` if you think it's cleaner; say why).
3. New entries in `open-questions.md`.
4. A `changelog.md` entry.
5. A short summary for Jackkie: the slice list, the top 3 risks, and the questions he must answer before coding starts.

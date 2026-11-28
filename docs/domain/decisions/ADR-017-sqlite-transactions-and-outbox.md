# ADR-017: Transactions and the outbox on the phone (one writer, one queue)

- Date: 2026-11-28
- Status: proposed (technical; written by Claude Code from Jackkie's brief of 2026-11-26; Jackkie confirms because it amends accepted ADRs)
- Amends: ADR-008 (transactions carried by AsyncLocalStorage, retries), ADR-014 (outbox with a polling relay)

## Context
The shared use cases (ADR-015) call `transactions.run(...)` and `outbox.add(...)` without passing a transaction object. On the server, `AsyncLocalStorage` tells a repository which transaction it is in (ADR-008). React Native has no `AsyncLocalStorage`. On the phone there is one user, one app process and one database connection: there is no second writer to lock against.

`expo-sqlite` (SDK 58 docs) offers `withTransactionAsync` and `withExclusiveTransactionAsync`. The docs warn that with `withTransactionAsync` any query that runs while the transaction is open, even from outside the callback, joins the transaction. `withExclusiveTransactionAsync` avoids that but hands the callback its own transaction object, which repositories would need as a parameter, the thing ADR-008 avoids.

## Decision

### One queue for everything that touches the database
- Every call from the screens into the core goes through one FIFO queue, `CoreQueue`: `core.run((uc) => uc.createCard.execute(input))`. Commands and queries alike. Only one job runs at a time; the next starts when the previous one has settled.
- Outbox delivery and backup import / export are jobs on the same queue.
- Local SQLite reads take milliseconds, so queueing reads costs nothing a user notices. TanStack Query still caches on the screen side (plan-offline.md, O4).

### SqliteTransactionRunner
- Because only one job runs at a time, "is there a transaction open?" is a plain field on the runner (`depth`), not a per-async-context value:
  - `run(work)` with `depth = 0`: `BEGIN IMMEDIATE`, `depth = 1`, run `work`, `COMMIT`; on error `ROLLBACK` and rethrow; always reset `depth`.
  - `run(work)` with `depth > 0`: join (just run `work`), the same as ADR-008's nested `run`.
- Raw `BEGIN` / `COMMIT` on the one connection is safe for the same reason; the `withTransactionAsync` leak cannot happen because nothing outside the job runs meanwhile.
- A guard catches mistakes: the SQLite driver refuses a query issued while no queue job is running (a screen that bypassed the queue fails loudly in development and tests).
- `save` / `saveAll` opening their own transaction when called outside one, and `lockForMerge` and `outbox.add` refusing to run outside one, behave as on the server, so the shared contract tests hold for both.

### What each Postgres-only behaviour becomes
| Postgres behaviour | Where | On the phone | Why |
|---|---|---|---|
| `SELECT ... FOR UPDATE` on tags (TAG-10 merge, CARDTAG-07/08 tag version) | `prisma-tag.repository` | `lockForMerge` checks it is in a transaction and returns; no lock | one queue: no other transaction can run between the merge's reads and writes; `BEGIN IMMEDIATE` takes SQLite's write lock anyway |
| `pg_advisory_xact_lock` per user (DP-39 across tracks) | `prisma-practice.repositories` | none | two Starts cannot run at the same moment: they are two jobs in the queue |
| Retry on deadlock 40P01 / serialization 40001, then `TransactionConflict` (ADR-008 addendum) | `PrismaService.runInTransaction` | no retry; `TransactionConflict` is never raised | one connection cannot deadlock with itself; `SQLITE_BUSY` cannot occur without a second connection |
| `FOR UPDATE SKIP LOCKED` in the relay | `outbox-relay` | none | one drainer, on the queue |
| Unique (user, track, day) race → resume the first session (DP-01) | `start-daily-session` | unique index kept, race impossible | same code path, never taken |
| Versions and `If-Match` (CONFLICT-01) | every write | **kept**: the screen still passes the version it showed; outdated → the same error, nothing written | CONFLICT-01 is a confirmed rule "with no exceptions"; two screens in one app can still be out of date (e.g. a card edited from Study and from the list). The wording of "on another device" messages is O-10 |
| `unaccent`, ICU collation, Unicode `lower` | queries | done in the adapter (ADR-016) | SQLite lacks them |

### Outbox on the phone (ADR-014 kept, the relay replaced)
- The same `outbox_event` table and the same `Outbox` port: `outbox.add(events)` inside the command's transaction, so an answer and its `QuizAnswered` commit together.
- `deliverSoon()` puts a **drain job** on the queue right after the current command. No polling timer.
- The drain also runs at app start (after migrations) and when the app comes back to the foreground (`AppState` → `active`), so an event left behind by a crash or a kill is delivered next time.
- Each event is delivered in its own transaction: handlers run, the row is marked delivered, both commit together. A failing handler rolls back, the attempt and error are recorded, and `next_attempt_at` backs off (5 s doubling, at most an hour) exactly as ADR-014; a failing event never blocks newer ones. Due retries are picked up by the next drain (next command, foreground or start).
- At least once, idempotent handlers, out-of-order tolerant: unchanged. `QuizProgress` still remembers the last session and ignores older answers.
- Ordering bonus: because the drain is queued right after the answering command, `QuizProgress` is up to date before any later Start builds a set (DP-30). On the server this was only true after the next relay pass (≤ 5 s).

## Options considered
- **Pass a transaction handle through every repository call**: works with `withExclusiveTransactionAsync`; changes every domain repository interface (rejected in ADR-008).
- **A zone / async-context polyfill on Hermes**: fragile across `await` in React Native; adds a dependency for something a queue makes unnecessary.
- **`withTransactionAsync` without a queue**: a screen's read during a write would join or see the open transaction (the documented leak).
- **Keep a polling relay on the phone**: a timer that wakes the JS thread every 5 s for events that are almost always already delivered.

## Consequences
- Every core call from a screen is `await core.run(...)`. A slow job (backup import of a large file) delays the next screen read; the import screen shows progress and nothing else runs.
- `ADR-008` and `ADR-014` stay the server's design; this ADR adds the phone's. The SQLite side lives only in `apps/offline` and has its own tests (plan-offline.md, O2); the server's Prisma tests are unchanged.
- Integration tests for the SQLite side cover the ADR-014 list again: event stored with the answer, crash before delivery (drop the drain, reopen), rollback, double delivery, failing handler with backoff.

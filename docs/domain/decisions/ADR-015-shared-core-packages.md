# ADR-015: Domain and use cases move to shared packages; a second app runs them on the phone

- Date: 2026-11-28
- Status: accepted (written by Claude Code from Jackkie's brief of 2026-11-26; accepted by Jackkie 2026-12-01)
- Amends: ADR-006 (the app is UI only, online-only), ADR-007 (domain lives in `apps/api`, `packages/` never holds domain code)

## Context
Jackkie decided (2026-11-26, brief in `docs/offline/brief-2026-11-26.md`) to build a second Expo app, `apps/offline`: one user, no server, all data in a SQLite file on the phone. The Nest API and `apps/mobile` keep working unchanged. Both runtimes must run the **same** business rules, so the domain is moved, not copied.

What the code looks like today (checked 2026-11-28):
- `apps/api/src/*/domain/` (~2,500 lines) imports nothing from Nest, Prisma or Node. It is already portable.
- `apps/api/src/*/application/` (~2,250 lines) is not: 23 use cases use `@Injectable` / `@Inject` from `@nestjs/common`, and 5 files call `randomUUID` from `node:crypto` (`create-card`, `card-tags`, `track-commands`, `start-daily-session`, `import-quiz-set`). Some use cases are injected by class (e.g. `StartDailySession` takes `ListPoolQuizIds`, `GetQuizzesForPractice`, `SessionReader` without a token), which only works because of the Nest decorators.
- DI tokens live in `apps/api/src/<context>/<context>.tokens.ts` and are imported by use cases.

## Decision

### Layout
```
packages/
  domain/          @quizslayer/domain        pure TypeScript, depends on nothing
    src/card-library/  src/daily-practice/  src/question-bank/
  application/     @quizslayer/application   use cases, ports, query interfaces, read types, application errors
    src/card-library/  src/daily-practice/  src/question-bank/  src/shared/   depends on domain only
apps/
  api/       Nest: api/ (controllers, DTOs, filters), Prisma infrastructure, module wiring, Node adapters
  mobile/    unchanged
  offline/   Expo: screens, the composition root, and the SQLite wrapper (ADR-016, ADR-017):
    src/infrastructure/sqlite/   repositories, queries, transaction runner, outbox, backup, SqlDriver
```
- **Only the logic is shared.** The SQLite wrapper belongs to the offline app alone and is not a package (Jackkie, 2026-11-28). The API never sees it; the Prisma adapters stay in `apps/api`.
- **Data fork.** After the one-time import (ADR-016), the offline app's data has nothing to do with Postgres: no sync, no second copy, Postgres is not Jackkie's data any more (O-06). The code still shares one domain, so a rule change reaches both apps and both test suites.
- The per-context folder layout of CLAUDE.md stays the same inside the packages (`domain/` and `application/` per context), so moved files keep their relative imports.
- Package boundaries enforce what ESLint enforced before: `@quizslayer/domain` has no dependencies at all, `@quizslayer/application` depends only on `@quizslayer/domain`. ESLint `no-restricted-imports` stays as a second guard (below).

### Use cases are plain classes; each runtime wires them
- No decorators in `packages/`. A use case is a class whose constructor takes its ports, e.g. `new StartDailySession(transactions, tracks, sessions, progress, outbox, clock, ids, pool, quizzes, reader)`.
- **Nest** builds them with factory providers in `<context>.module.ts`. A small helper keeps that short:
  ```ts
  useCase(StartDailySession, [TRANSACTION_RUNNER, TRACK_REPOSITORY, DAILY_SESSION_REPOSITORY,
    QUIZ_PROGRESS_REPOSITORY, OUTBOX, CLOCK, ID_GENERATOR, ListPoolQuizIds, GetQuizzesForPractice, SessionReader])
  // → { provide: StartDailySession, useFactory: (...deps) => new StartDailySession(...deps), inject: [...] }
  ```
  Tokens (`*.tokens.ts`) move from the contexts into `apps/api`: only Nest needs them.
- **apps/offline** builds them by hand in one composition root (`src/core/compose.ts`), with no DI library.

### Ports the application layer needs
| Port | Today | Node / Nest (apps/api) | Phone (apps/offline) | Tests |
|---|---|---|---|---|
| `Clock` | exists | `systemClock` | `systemClock` (phone clock, see O-03) | fixed clock |
| `IdGenerator` (new) | `node:crypto` in 5 files | `randomUUID` from `node:crypto` | `Crypto.randomUUID()` from `expo-crypto` | sequential ids |
| `TransactionRunner` | exists | `PrismaTransactionRunner` (ADR-008) | `SqliteTransactionRunner` (ADR-017) | in-memory / better-sqlite3 |
| `Outbox` + `OutboxHandlers` | exist | `OutboxRelay` (ADR-014) | `SqliteOutbox` drained after each command (ADR-017) | same as runtime |
| `EventPublisher` | exists (logging) | `LoggingEventPublisher` | console logger | no-op |
| Repository interfaces (domain) | exist | `Prisma*Repository` (existing int tests) | `Sqlite*Repository` | SQLite suites in `apps/offline` |
| Query interfaces (`application/*-queries.ts`) | exist | `Prisma*Queries` (existing int tests) | `Sqlite*Queries` | SQLite suites in `apps/offline` |
- The phone's timezone is an input of the use cases today (`X-Time-Zone` → `timeZone`), not a port. The offline app passes `Intl.DateTimeFormat().resolvedOptions().timeZone`. No new port.
- The current user is an input too (`userId`). The offline app has one local user id (ADR-016).

### ESLint guards (new paths)
- `packages/domain/**`: refuses `@nestjs/*`, `@prisma/*`, `class-validator`, `class-transformer`, `expo*`, `react*`, `node:*`, and `@quizslayer/*` other than itself.
- `packages/application/**`: refuses the same list except `@quizslayer/domain`.
- `apps/offline/src/infrastructure/sqlite/**`: refuses `react*` and screen code, and application use cases (only `application/*-queries` and `shared/` ports, the same rule as `infrastructure/` in the API). `expo-sqlite` is imported only by the driver file.
- `apps/api` keeps its Prisma and cross-context rules; its `domain/` rule is removed once its `domain/` folders are empty.
- The `reconstitute()` rule (only mappers may call it) also covers the offline app's SQLite mappers.
- `apps/offline/**` refuses `apps/api` and `apps/mobile` imports; screens refuse `src/infrastructure/**` (they call the core through the queue only).

### What changes in ADR-006 and ADR-007 (and CLAUDE.md, once this is accepted)
- ADR-006: "The app is UI only" stays true for `apps/mobile`. `apps/offline` is UI **plus** a composition root that runs the shared use cases on the phone. Its screens still contain no business rules: every rule is in `packages/domain` or `packages/application`. "Online-only in v1" stays true for `apps/mobile`.
- ADR-007: "`packages/` never holds domain code" becomes "domain code lives **only** in `packages/domain`, use cases only in `packages/application`". `apps/api` keeps the HTTP layer, Prisma and Nest wiring.
- CLAUDE.md sections to update after acceptance: Repo layout, Folder layout per bounded context, Keep the framework out of the domain (paths), Stack (add `apps/offline`), and a new `apps/offline/CLAUDE.md`.

## Options considered
- **A shared `packages/sqlite` with contract suites run against Prisma too**: proves both adapters equal, but ties the offline app's storage to the server's tests. Not wanted: the offline app is a data fork; only the logic is shared (Jackkie, 2026-11-28).
- **Copy the domain into `apps/offline`**: fastest start; two copies of every rule drift apart, and every rule fix is two commits. Ruled out by Jackkie (decision 2).
- **One package `packages/core` (domain + application)**: one package to set up; the domain → application direction would rest on ESLint only. Two packages make the direction a dependency fact for the price of one more `package.json`.
- **Keep Nest decorators in the shared classes** (ship `@nestjs/common` and `reflect-metadata` to the phone): works in Metro, but puts the framework back into the core the CLAUDE.md rules keep it out of.
- **A DI container on the phone** (tsyringe, inversify): needs decorators or metadata too; ~25 use cases are easy to wire by hand.

## Consequences
- Every use case gets an explicit factory provider in Nest. More lines in `*.module.ts`, no magic.
- `rules:coverage` must scan `packages/*` tests as well as `apps/api` tests.
- Packages are built with TypeScript project references (`tsc -b`) to `dist/` for Node; Metro (pnpm workspaces, SDK 58) and Jest read the same output or the source through `exports`. Exact setup is decided in slice O1.1.
- The domain must run on Hermes (the phone's JS engine) as well as Node. Risk: `String.prototype.normalize`, Unicode property regexes (`\p{Nd}`, TAG-01), `Intl.DateTimeFormat` with `timeZone` (`LocalDate`) and `Intl.Collator`. Slice O0 checks them in Expo Go before anything moves.
- The move is done in small commits with no behaviour change (docs/offline/plan.md, Phase O1): the API's unit, integration and e2e tests must stay green after each one.

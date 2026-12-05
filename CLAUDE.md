# QuizSlayer — agent rules

QuizSlayer is a study app with two main features: flashcards (Card Library) and "10 Quizzes per day" (Daily Practice) for tests like IELTS, TOEIC and HSK. It is built docs-first with Domain-Driven Design, both to learn DDD and to be used for real.

## Source of truth
- Business knowledge lives in `docs/domain/`. Code follows the docs, never the reverse.
- Before working on a context, read `docs/domain/glossary.md` and `docs/domain/contexts/<context>.md`.
- Rule status: `confirmed` = Jackkie decided it. `draft` = proposed, not approved yet.
- Only `confirmed` rules may be implemented.

## Never invent business rules
- If a rule is missing, unclear, or only `draft`: add it to `docs/domain/open-questions.md` and ask Jackkie. Do not guess.
- When you propose a rule, mark it `draft`. Only Jackkie moves it to `confirmed`.

## Language
- Code names (classes, methods, events, tables) must match `glossary.md` exactly.
- New term: add it to `glossary.md` first, then use it.
- Use business words in code: `card.moveToTrash()`, not `card.softDelete()`.

## Keeping docs current
- A code change that reveals or changes a rule updates the docs in the same commit.
- After each modelling session, add an entry to `docs/domain/changelog.md`.
- Significant, hard-to-reverse decisions get an ADR in `docs/domain/decisions/`.
- Ideas for later go to `docs/domain/backlog.md`.

## Stack (ADR-005)
- NestJS + Prisma + PostgreSQL, TypeScript. One app, one Nest module per bounded context (modular monolith). No microservices.

- Mobile app: React Native with Expo (ADR-006). The app is UI only: it calls the API and contains no business rules.
- Offline app: Expo, one user, SQLite on the phone, no server (ADR-015..ADR-018, `docs/offline/plan.md`). It runs the shared use cases from `packages/` on the phone; its screens contain no business rules.

## Repo layout (ADR-007 one repo, pnpm workspaces; ADR-015 shared core)
```
QuizSlayer/
  packages/domain/       @quizslayer/domain: business rules (aggregates, value objects, events, errors, repository interfaces). Depends on nothing.
  packages/application/  @quizslayer/application: use cases, ports, query interfaces, read types. Depends only on @quizslayer/domain.
  apps/api/              NestJS backend: HTTP layer, Prisma infrastructure, Nest wiring, Node adapters
  apps/mobile/           Expo app, online: UI only (own CLAUDE.md)
  apps/offline/          Expo app, offline: screens + SQLite wrapper + composition root (own CLAUDE.md)
  docs/                  domain docs, plans
  docker-compose.yml
```
- Domain code lives **only** in `packages/domain`, use cases only in `packages/application`. Both run on Node (the API) and on Hermes (the offline app), so they are pure TypeScript: no Nest, Prisma, Expo, React or Node modules (ESLint guards in `packages/eslint-guards.mjs`).
- `apps/mobile` and `apps/offline` never import from `apps/api`, and not from each other. If shared API types are needed, generate them from the API's OpenAPI spec into `packages/`.
- Keep API changes backward compatible: an installed app can be older than the server.

## Folder layout per bounded context
```
packages/domain/src/<context>/        aggregates, value objects, domain events, domain errors, repository interfaces
packages/application/src/<context>/   use cases (one class per command/query), transactions, query interfaces + read types (screen data)
packages/application/src/shared/      ports used by every context: Clock, IdGenerator, TransactionRunner, Outbox, EventPublisher
apps/api/src/<context>/
  infrastructure/   Prisma repositories + mappers
  api/              Nest controllers, DTOs, exception filters
  <context>.module.ts, <context>.tokens.ts   Nest wiring: useCase(Class, [deps]) providers, DI tokens
apps/offline/src/infrastructure/sqlite/      SQLite repositories, queries, mappers (offline app only, from Phase O2)
```
Import them by path: `@quizslayer/domain/card-library/card`, `@quizslayer/application/shared/clock`.
Dependencies point inward only: api → application → domain; infrastructure → domain, plus the application query interfaces (`*-queries.ts`) it implements, nothing else from application. Never domain → anything else. A context never imports another context's domain. Enforced by ESLint `no-restricted-imports` in `packages/*` and on `infrastructure/` in the apps.

## Keep the framework out of the domain (strict)
NestJS and Prisma make it tempting to mix framework code into the domain. Don't:
- `packages/domain` and `packages/application` must not import `@nestjs/*`, `@prisma/*`, `class-validator`, `class-transformer`, Expo, React or Node modules; the domain must not import the application package. Enforced by ESLint `no-restricted-imports` (`packages/eslint-guards.mjs`); never disable it.
- No decorators in `packages/`: no `@Injectable`, `@Inject`, `@Entity`, `@IsString`, `@ApiProperty`. Use cases are plain classes; Nest builds them with `useCase(Class, [deps])` factory providers (`apps/api/src/shared/use-case.provider.ts`), the offline app by hand.
- A domain entity is not a Prisma model. Repositories never return Prisma types; a mapper converts rows ↔ domain objects.
- DTOs (`class-validator`) live in `api/` and only check request shape. Business rules (e.g. TAG-01 tag name) live in value objects, even if the DTO also checks length.
- The domain throws domain errors (e.g. `CardIsTrashed`), never `HttpException` or plain `Error`. An exception filter in `api/` maps domain errors to HTTP status codes.
- Only repositories touch `PrismaService`. Controllers and use cases never do.
- Repository interfaces are defined in `packages/domain`, implemented in each app's `infrastructure/`, bound with Nest DI tokens in the API (tokens live in `apps/api`, never in `packages/`).
- No business logic in controllers, Prisma middleware/extensions, or DB triggers.

## Code rules
- Business rules are checked in the domain class before anything is written to the DB. No raw SQL that changes data behind an aggregate's back. (Raw SQL for locking, e.g. `SELECT ... FOR UPDATE`, is fine.)
- One command changes one aggregate in one transaction. Other aggregates react to domain events.
- Exception: when the business needs a change across many aggregates to be all-or-nothing, it may run in one transaction, still through each aggregate's methods. Only with an ADR (e.g. ADR-004: tag merge).
- Every rule ID (e.g. `TAG-03`) has at least one test whose name starts with the rule ID: `it('TAG-03: rejects a duplicate tag name for the same user')`.
- Domain tests are plain unit tests: no Nest testing module, no DB. They live next to the code in `packages/`.
- Reads that return or count cards must say which card state they want (`findActive`, `findTrashed`). No `findAll`.
- All times are stored and compared in UTC. The app converts to local time for display.
- A new or changed use case follows `docs/use-case-checklist.md`.
- Contexts talk through public application services or events, never through each other's tables or repositories.

## Decide alone vs ask Jackkie
Decide alone (note it in the commit message; an ADR if it is hard to reverse):
- Technical choices: libraries, internal structure, test tools, build setup — within the rules above.
- Visual design: layout, spacing, typography, the exact light/dark colors for each palette key (UI-07).
- Names of internal things that are not in the glossary.

Always ask (write it in `docs/domain/open-questions.md`, keep working on what is not blocked, stop at the checkpoint):
- Business rules and anything a user experiences as behaviour: what happens when…, limits, order, wording of messages.
- New glossary terms, or changes to a `confirmed` rule.
- Implement a confirmed answer exactly as confirmed. If you think it is wrong or incomplete, ask; never record your own variant as Jackkie's answer.

## Before each commit
1. Tests, lint, tsc and rules coverage pass. The git pre-commit hook (`.githooks/pre-commit`) runs them again.
2. Stage with `git add`, then run `/ddd-review` on the staged diff, including its impact step on code outside the diff. Fix every `must fix`, re-stage, review again. The pre-commit hook also runs `test:int` when the database, events or the outbox are staged.
3. Commit in its own command: no `git add … && git commit`, no `-a`, no `--no-verify`. Put the review summary line in the commit body.
- `.claude/hooks/ddd-review-gate.mjs` (Claude Code hook) blocks `git commit` until the staged code has a review. Never run `--mark` without doing the review.
- Docs-only commits need no review.

## Work plan
- Online app: `docs/plan.md`. Offline app: `docs/offline/` (start with its `README.md`, then `plan.md`). Stop at each checkpoint and let Jackkie review before moving on — except during a **continuous run** (below).

## Offline track is paused: hands off
- Do not read, edit, create or delete anything in `docs/offline/` or `apps/offline/` unless Jackkie directly asks for work on the offline app in his current message.
- This includes "helpful" side edits: stale text, progress boxes, renames, lint or formatting fixes. Note what you found in your reply instead.
- If a change elsewhere (e.g. a new rule in `packages/domain`) will affect the offline app, say so in your reply; do not update the offline files yourself.

## Continuous run
When a plan says a stretch is a continuous run (none active now: the backend run of Phases 8–10 was paused by Jackkie after 9b on 2026-12-05 to set up Firebase, see `docs/plan.md`; the one before, 6e.1 → 6f.1, finished in November 2026):
- Don't stop to ask. For a behaviour question, build the recommended choice, log it in `docs/domain/open-questions.md` as `provisional, built: <what>`, and keep going. Jackkie reviews these later.
- Never record a provisional choice as `confirmed`.
- Each slice: tests, lint, tsc, rules coverage → stage → `/ddd-review` → commit → tag → next slice. `git pull` first; don't push.
- Stop only after the run's last slice, if something irreversible or destructive is needed (data loss, a migration that drops data, pushing to a remote), or if tests can't be made green.

## Modelling sessions
- Use `/domain-interview` to run a session: one question at a time, docs updated after each answer.

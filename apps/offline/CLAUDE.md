# QuizSlayer offline — agent rules (draft)

Read the root `CLAUDE.md` first; it applies here too. This app follows `docs/plan-offline.md` and ADR-015..ADR-018, which are **proposed**, not accepted yet; this file becomes final when they are.

## What this app is
- One user (Jackkie), no server, no login. All data in one SQLite file on the phone; backups are files the user exports and imports.
- After the one-time import from Postgres (plan-offline.md, O6) the data has no link to Postgres.
- Business rules live only in `packages/domain` and `packages/application` (ADR-015, from Phase O1). This app runs them; it never re-implements one. Screens contain no business rules.
- The SQLite wrapper (`src/infrastructure/sqlite/`, from Phase O2) belongs to this app only. Screens never import it: they call the core through the queue (ADR-017).

## Never import
- `apps/api` or `apps/mobile` (ESLint `no-restricted-imports`). Code is copied from `apps/mobile` once, when a phase says so (O4), never imported.

## Expo Go
- Daily development runs in Expo Go (SDK 58). Every native module must be one Expo Go includes; check the docs page's "Included in Expo Go" badge before adding one. Pure JS libraries (e.g. `fflate`) are fine.
- The domain must work on Hermes, not only Node. The Self-check screen (`src/app/index.tsx`, Phase O0) shows the JS features and native modules the app relies on; extend it when a new one is needed.

## Text
- Product screens follow `apps/mobile/CLAUDE.md` → Text, time, theme (i18n, colors from the theme).
- Exception: the Self-check screen is a developer tool. Its English labels are not app text and skip i18n.

## Checks before a commit
`pnpm --filter @quizslayer/offline lint`, `typecheck`, `test`.

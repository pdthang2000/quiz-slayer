# QuizSlayer offline — agent rules

Read the root `CLAUDE.md` first; it applies here too. This app follows `docs/offline/plan.md` and ADR-015..ADR-018 (accepted 2026-12-01).

## What this app is
- One user (Jackkie), no server, no login. All data in one SQLite file on the phone; backups are files the user exports and imports.
- After the one-time import from Postgres (docs/offline/plan.md, O6) the data has no link to Postgres.
- Business rules live only in `packages/domain` and `packages/application` (ADR-015). Import them by path, e.g. `@quizslayer/domain/card-library/tag-name`; Metro reads their TypeScript source (`react-native` export condition), Jest and tsc map to it too. This app runs them; it never re-implements one. Screens contain no business rules.
- The SQLite wrapper (`src/infrastructure/sqlite/`, from Phase O2) belongs to this app only. Screens never import it: they call the core through the queue (ADR-017).

## Never import
- `apps/api` or `apps/mobile` (ESLint `no-restricted-imports`). Code is copied from `apps/mobile` once, when a phase says so (O4), never imported.

## Expo Go
- Daily development runs in Expo Go (SDK 58). Every native module must be one Expo Go includes; check the docs page's "Included in Expo Go" badge before adding one. Pure JS libraries (e.g. `fflate`) are fine.
- The domain must work on Hermes, not only Node. The Self-check screen (`src/app/index.tsx`, Phase O0) shows the JS features and native modules the app relies on; extend it when a new one is needed.

## Text
- Product screens follow `apps/mobile/CLAUDE.md` → Text, time, theme (i18n, colors from the theme).
- Exception: the Self-check screen is a developer tool. Its English labels are not app text and skip i18n.

## Layout gotchas
- **iOS header covers the top of a scroll view.** The native Stack header is see-through, so without a setting the first rows of a `ScrollView` / `FlatList` / `SectionList` are drawn behind it: the title sits too high and the top buttons cannot be tapped. Happened on the offline Self-check and on Settings → Add track (2026-12-01). Every scroll view sets `contentInsetAdjustmentBehavior="automatic"`; a row inside a page that is never under the header (e.g. horizontal chips) sets `"never"` with a comment. ESLint enforces it (`no-restricted-syntax` in `eslint.config.js`); never disable it. Lint cannot see the other form of the bug: a plain `View` above the scroll view (e.g. the session's "4 / 10" counter, 2026-12-01) is also drawn behind the header, so put top-of-screen content inside the scroll view as its first row. Check a new screen on the iPhone, not only in tests: tests do not see the header.

## Checks before a commit
`pnpm --filter @quizslayer/offline lint`, `typecheck`, `test`.

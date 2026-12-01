# QuizSlayer mobile — agent rules

Read the root `CLAUDE.md` first; it applies here too. This file adds the app-specific rules.
`AGENTS.md` (from the Expo template) has Expo command tips; check the docs for the installed SDK, not memory.

## The app is UI only
- No business rules in the app. The API decides (limits, tag names, merges, conflicts). The app shows what the API returns and maps error codes to messages.
- The app may do shape checks for convenience (e.g. disable Save while a field is empty), but the server's answer always wins.
- Never import from `apps/api`. Shared API types, when needed, are generated from the API's OpenAPI spec into `packages/`.
- Use glossary words in UI code and strings: Card, Tag, Trash, Move to trash, Restore, Delete permanently.

## Talking to the API
- All requests go through `src/api/` (the base URL comes from config: `EXPO_PUBLIC_API_URL`).
- Every change sends the version the screen showed in `If-Match` (CONFLICT-01). Never send a version the screen did not show.
- On 409 `CardChanged` / `TagChanged` / `TrashChanged`: show the message and reload that screen.
- Screens reload when you return to them; every list has pull to refresh.

## Text, time, theme
- All text goes through i18n (`src/i18n/`, UI-11). No literal UI strings in components. English is the only language in v1.
- Error messages are looked up by the server's error code (`errors.<Code>`); the server's `message` is for logs only.
- Times arrive in UTC; convert to local time only for display.
- Dark mode follows the phone by default (UI-12); the user can pick Light or Dark in Settings (UI-17). Colors come from the theme, never hard-coded in screens.
- Navigation pieces (`ThemeProvider`, `DarkTheme`, `Drawer`, `DrawerItemList`, `usePreventRemove`…) come from `expo-router` or `expo-router/drawer`, never from `@react-navigation/*`: expo-router ships its own copy, and the other copy is silently ignored (ADR-012).

## Layout gotchas
- **iOS header covers the top of a scroll view.** The native Stack header is see-through, so without a setting the first rows of a `ScrollView` / `FlatList` / `SectionList` are drawn behind it: the title sits too high and the top buttons cannot be tapped. Happened on the offline Self-check and on Settings → Add track (2026-12-01). Every scroll view sets `contentInsetAdjustmentBehavior="automatic"`; a row inside a page that is never under the header (e.g. horizontal chips) sets `"never"` with a comment. ESLint enforces it (`no-restricted-syntax` in `eslint.config.js`); never disable it. Lint cannot see the other form of the bug: a plain `View` above the scroll view (e.g. the session's "4 / 10" counter, 2026-12-01) is also drawn behind the header, so put top-of-screen content inside the scroll view as its first row. Check a new screen on the iPhone, not only in tests: tests do not see the header.

## Decide alone vs ask
- Follow the root `CLAUDE.md`. Layout, spacing, typography and the exact palette hex values are yours to decide.
- Behaviour the user notices (what happens when…, wording of messages, limits) is Jackkie's: write it in `docs/domain/open-questions.md`, keep going on what is not blocked.

## Checks before a commit
`pnpm --filter @quizslayer/mobile lint`, `typecheck`, `test`.

# ADR-020: QCoins design: wallet, earning, Freeze and Unfreeze

- Date: 2026-12-03
- Status: accepted (technical design by Claude Code; accepted by Jackkie 2026-12-03). The rules are DP-72..DP-85 in `contexts/daily-practice.md`, all confirmed.

## Context
QCoins are earned (check-in, finished sets) and spent on an Unfreeze (DP-72..DP-85). Three things in today's design are affected:
- Streaks are **computed, not stored** (ADR-013): `streakLength` and `bestStreak` in `packages/domain/src/daily-practice/streak.ts` take the days with a finished set. A paid Unfreeze is a new fact that the finished sessions cannot give us, so something must now be stored.
- Earning for a finished set reacts to `DailySessionFinished`, which is delivered **at least once** and possibly out of order through the outbox (ADR-014).
- The "once a day" rules (check-in, Y for the first set) need memory of what was already earned, but a wallet that loads its whole history would grow forever.

## Decision

### Where QCoins live: inside Daily Practice
All QCoin rules are DP rules, and the Unfreeze price and window depend on Daily Practice's streaks and sessions. A separate context would have to copy or query those streaks for every decision. If QCoins later earn from other places (cards, social), they can move to their own context, which reacts to events.

Code: `packages/domain/src/daily-practice/` (`qcoins.ts`, `freeze.ts`, `qcoin-wallet.ts`), use cases in `packages/application/src/daily-practice/`.

### One aggregate: `QCoinWallet` (one per user)
| Holds | Why |
|---|---|
| `balance` (never below 0) | DP-84: greyed button, `NotEnoughQCoins` |
| `version` | concurrent check-in, earning and Unfreeze (CONFLICT-01 style, optimistic) |
| the **ledger entries of the last 3 days** (loaded by the repository, older ones not loaded) | "once a day" checks. Older days can no longer change: check-in is today only (DP-80), and a set can be finished at most one day late (DP-52, DP-85). |

Each change appends a **ledger entry**: `(user, day, reason, amount, sessionId?, scopes?)`, with reasons `check-in` (+5), `first-set` (+10), `extra-set` (+2), `unfreeze` (−price). The ledger is the history; the balance is kept in step with it in the same transaction. A unique key on `(user, reason, day)` for check-in and `(user, sessionId)` for set earnings backs up the domain checks in the database.

Constants `X = 5`, `Y = 10`, `I = 2`, `U = 150` live in the domain (DP-76, DP-77, DP-81).

### Earning
- **Check-in** (DP-80): command `checkIn(user, today)` → `wallet.checkIn(day)`; a second one that day is +0, not an error (the app may call twice after a reinstall).
- **Finished set** (DP-75, DP-76, DP-85): an outbox handler for `DailySessionFinished` → `wallet.earnForFinishedSet(sessionId, sessionDay)`. The day is the session's day, not the day it was finished (DP-85). The first set of that day earns Y, each further set earns I. The same `sessionId` twice earns nothing (at-least-once delivery). If two sets of one day arrive out of order, the one delivered first gets Y; the day's total is the same either way.
- Earning starts only for signed-in users (DP-79): the demo user (`AUTH_MODE=demo`) earns nothing.

### Freeze: computed, not stored
A pure domain function over the user's days decides whether a streak is frozen today:
- A day is **missed** when no set of it is finished and it can no longer be finished: at the end of that day if it was never started, at the end of the next day if it was started (DP-52, DP-83).
- A streak is **frozen** when its last run of missed days is 1 or 2 days long (DP-72), has a counted day just before it, and became final **yesterday**, so today is the day of return (DP-82). Example (DP-83): Mon started, Tue ends unfinished → final at the end of Tue → Unfreeze open on Wed only.
- Each streak is checked separately: the overall streak and every active track (DP-19, DP-78).

### Unfreeze: one command, one aggregate
`unfreeze(user, today, expectedPrice)`:
1. Loads the wallet, and reads (does not change) the finished and started days of the user's sessions.
2. A domain service finds every frozen streak and the price: `U × ceil(longest frozen streak / 30) × missed days` (DP-77, DP-78, DP-84).
3. `wallet.unfreeze(frozenStreaks, price, expectedPrice)`:
   - price ≠ `expectedPrice` → `UnfreezePriceChanged` (409, W18): the user confirmed a different price.
   - balance < price → `NotEnoughQCoins`.
   - otherwise: balance − price, a ledger entry, and **unfrozen days** stored per scope (`overall` or a track id) for exactly the streaks that were frozen.

Only the wallet changes, so this is one transaction without an exception ADR.

### Streaks with unfrozen days
`streakLength` and `bestStreak` take **counted days** = finished days ∪ unfrozen days of that scope. Unfrozen days are stored per scope so that an old, already broken track does not get a free day from someone else's Unfreeze. Example: IELTS last studied in October; an Unfreeze for Mon saves HSK4 and overall, and IELTS stays 🔥0. Unfrozen days are still not finished days (DP-23): History shows them as 🧊 (DP-84), and they earn no QCoins.

### API
- `POST /qcoins/check-in` (sends `X-Time-Zone`) → `{ earned, balance }`.
- `GET /practice/today` gains `qcoins: { balance }` and `frozen: { streakDays, missedDays, price } | null`. Older apps ignore the new fields.
- `POST /practice/unfreeze { expectedPrice }` → 200 with the new streaks, or 409 `UnfreezePriceChanged`, or 422 `NotEnoughQCoins`.
- Built in slice 9c (2026-12-05), with these details: Today also has `overallFrozenStreak` and, per track, `frozenStreak` (the 🧊 length, null when not frozen); `qcoins` and `frozen` are null without an account (DP-79), and a check-in without an account answers `{ earned: 0, balance: 0 }`. `POST /practice/unfreeze` answers with the Today screen; nothing frozen → 409 `NothingToUnfreeze`; a wallet changed meanwhile → 409 `QCoinWalletChanged`. `GET /practice/tracks/:id/best-streak` gains `unfrozenDays` (newest first) for the 🧊 days in History. Streaks and Best count the unfrozen days of their own scope.

## Options considered
- **A separate QCoins context reacting to events.** Clean boundaries, but every Unfreeze would need Daily Practice's streak data copied or queried across contexts. More moving parts for no gain today.
- **Stored streak counters** (dropped in ADR-013 already). They would make "frozen" easy to read, but they become a second source of truth again, and DP-15 or DP-52 would need special cases.
- **Unfrozen days for every streak of the user** (not per scope). Simpler, but it gives free days to tracks that were not frozen.
- **The wallet loads its whole ledger.** Simplest, but it grows forever; the 3-day window covers every rule.
- **Balance computed from the ledger on every read.** No balance column to keep in step, but every Today read sums the whole history. The stored balance is updated in the same transaction as its ledger entry, so it cannot drift.

## Consequences
- New tables (singular, like every other table): `qcoin_wallet` (user, balance, version), `qcoin_ledger_entry`, `unfrozen_day` (user, scope, day). The once-a-day keys are partial unique indexes: one `check-in` and one `first-set` line per user and day. The migration only adds tables.
- `streak.ts` changes its input from "finished days" to "counted days". Every existing DP-19, DP-65 and DP-69 test must stay green with no unfrozen days.
- `DailySessionFinished` gets its first real handler; the integration tests of ADR-014 (repeat delivery, crash, failing handler) are repeated for it.
- The offline app shares `packages/`, so it gets the code too, but it has no sign-in and does not wire it (DP-79).

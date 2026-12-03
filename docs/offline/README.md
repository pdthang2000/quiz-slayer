# Offline app — start here

Everything about `apps/offline` (one user, SQLite on the phone, no server) lives in this folder,
except what belongs to the whole domain: rules in `docs/domain/contexts/`, ADR-015..ADR-018 in
`docs/domain/decisions/`, and the O-*, IC-* and QI-* questions in `docs/domain/open-questions.md`.

| File | What it is |
|---|---|
| `README.md` | This page: where the work stands and what to do first when it resumes |
| `plan.md` | The build plan: phases O0–O6, progress boxes, checkpoints |
| `brief-2026-11-26.md` | Jackkie's original brief for the offline app |
| `ddd-review.md` | Findings from `/ddd-review` on each offline slice (fixed / later) |

## Where it stands (paused 2026-12-02)
- O0 done (Self-check 15 / 15 on the iPhone).
- O1 built: domain and use cases moved to `packages/domain` and `packages/application`; the API runs them.
  The work is on `main` (commits `bc8638d`..`9f97e4b`); there is no separate branch.
- Checkpoint O1: items 1–3 verified by Claude (2026-12-02); items 4–5 below are open.
- Paused to work on new domain logic first.

## When we resume: do these first

### 1. Checkpoint O1 smoke test (Jackkie, on the iPhone, ~15 min)
Run the online app: Postgres container up, the API built and started, `apps/mobile` in Expo Go on the
same Wi-Fi as the Mac (check the Mac's address with `ipconfig getifaddr en0`; `apps/mobile/.env` must
point at it).

| # | Do | Expect |
|---|---|---|
| 1 | Cards → + → front `Dog`, back `a mammal that barks`, tags `Animals` and `pitbull` → Save | Dog shows in the list |
| 2 | Tags → long-press `pitbull` → Rename → `Animals` | Merge prompt → confirm → Dog has only #Animals |
| 3 | Cards → Dog → ⋯ → Move to trash (don't tap Undo) | Dog is gone; Undo toast shows |
| 4 | Trash → Dog → ⋯ → Restore | Dog is back with #Animals |
| 5 | Dog → ⋯ → Edit → back `a loyal pet` → Save | The new back shows when flipped |
| 6 | Today → start a set | "1 / 10" visible below the header |
| 7 | Pick a wrong answer | "✗ Your answer" on a deep-red row, "✓ Correct answer" on a light-green row |
| 8 | Edit, then save → Save | Editor opens filled in → back to the quiz with "Saved ✓" |
| 9 | Another wrong answer → Save as card | "Saved ✓" at once |
| 10 | Finish the set | Result "X / 10 correct" |

All ✓ → tick Checkpoint O1 in `plan.md`, tag `offline-o1`, then start Phase O2.

### 2. Decision for Jackkie: the online plan's open checkpoints
`docs/plan.md` still has Checkpoint 4 (a week of card study) and Checkpoint 6 (a week of daily sets).
The offline plan's Checkpoint O6 is also a week of real use, on the app Jackkie will use every day.

| Option | Effect |
|---|---|
| a. O6 replaces them (recommended) | Mark Checkpoints 4 and 6 "replaced by Checkpoint O6"; Phase 7's imports are covered by O5 (ADR-018), the full shared-content pipeline stays in the backlog. Then archive `docs/plan.md`. |
| b. Keep them | Do a week on the online app first, then tick them |
| c. Drop them | Close them with no replacement |

### 3. `start:dev` crash — solved 2026-12-02 (no code change)
`pnpm --filter @quizslayer/api start:dev` once crashed with `Cannot find module …/apps/api/dist/main`.
Cause: an older `start:dev` was still running. Only its child process (`node … dist/main`) had been
stopped, so its `nest start --watch` parent kept watching, and two compilers wrote into the same
`dist/` at once. Three clean runs of `start:dev`, including after a package change, all started fine.
Lesson: stop the whole `start:dev` (Ctrl+C in its terminal, or `pkill -f "nest start --watch"`), not
only the `node dist/main` it starts; check with `pgrep -fl "nest start|dist/main"`.

### 4. Still open before later phases
- Confirm the provisional answers O-01..O-11.
- Before O5: answer QI-01..QI-08 and IC-01..IC-03.

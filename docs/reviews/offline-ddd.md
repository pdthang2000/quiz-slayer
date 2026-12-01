# DDD review — offline app (apps/offline)

Scope: `apps/offline`, slice by slice (`docs/plan-offline.md`). Found by `/ddd-review` on each staged diff.

Verdicts: **fixed** · **false positive** (not a problem, reason given) · **later** (real, not worth fixing now; when to revisit).

| # | Slice | File | Finding | Verdict |
|---|---|---|---|---|
| 1 | O0.1 | `apps/offline/src/self-check/engine-checks.ts` | The TAG-01 pattern and `LocalDate.of` are copied from `apps/api` domain code as test vectors, so they can drift from the real rules. Allowed for O0 only (the domain has not moved, and the app must not import `apps/api`). | **later**: in O1.5, import `TagName` and `LocalDate` from `packages/domain` instead and delete the copies. |
| 2 | O0.1 | `apps/mobile` tests | Right after `pnpm install` re-linked the workspace, one mobile test failed once (145 tests); three reruns were green. Not caused by a code change (`apps/mobile` untouched). Likely a timing-dependent test on a cold Jest cache. | **later**: if it fails again, find the test with `--runInBand --verbose` and fix the timing. |
| 3 | O1.1 | `apps/api/test/jest-int.json`, `jest-e2e.json` | Both configs gained a `moduleNameMapper` for `@quizslayer/*`, but `test:int` and `test:e2e` were not run: Docker Desktop was paused. Nothing imports the packages yet, so the mapper cannot change a result today. | **later**: run `pnpm test:int` and `pnpm test:e2e` as soon as Postgres is up, and before O1.4 (the first slice whose imports use the mapper). |

# DDD review — offline app (apps/offline)

Scope: `apps/offline`, slice by slice (`docs/plan-offline.md`). Found by `/ddd-review` on each staged diff.

Verdicts: **fixed** · **false positive** (not a problem, reason given) · **later** (real, not worth fixing now; when to revisit).

| # | Slice | File | Finding | Verdict |
|---|---|---|---|---|
| 1 | O0.1 | `apps/offline/src/self-check/engine-checks.ts` | The TAG-01 pattern and `LocalDate.of` are copied from `apps/api` domain code as test vectors, so they can drift from the real rules. Allowed for O0 only (the domain has not moved, and the app must not import `apps/api`). | **later**: in O1.5, import `TagName` and `LocalDate` from `packages/domain` instead and delete the copies. |
| 2 | O0.1 | `apps/mobile` tests | Right after `pnpm install` re-linked the workspace, one mobile test failed once (145 tests); three reruns were green. Not caused by a code change (`apps/mobile` untouched). Likely a timing-dependent test on a cold Jest cache. | **later**: if it fails again, find the test with `--runInBand --verbose` and fix the timing. |

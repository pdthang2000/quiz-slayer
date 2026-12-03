# DDD review — Social (Phase 8c and Phase 10)

Scope: `packages/domain/src/social`, `packages/application/src/social`, `apps/api/src/social`. Found by `/ddd-review` during the continuous run of Phases 8–10.

Verdicts: **fixed** · **false positive** (not a problem, reason given) · **later** (real, not worth fixing now; when to revisit).

| # | Finding | Verdict |
|---|---|---|
| 1 | `mappers.ts` rebuilds a stored username with `Username.create`, so a later, stricter SOC-04 would stop old rows from loading. | later: if SOC-04 ever gets stricter, add `Username.reconstitute` (no checks) for stored rows first |
| 2 | "Username is unique" is checked in the use cases (`assertFree`), not inside `Profile`. | false positive: uniqueness is across all profiles; one aggregate cannot see the others. The use case asks the repository, and the unique index backs it up |

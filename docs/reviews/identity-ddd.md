# DDD review — Identity (Phase 8)

Scope: `packages/domain/src/identity`, `packages/application/src/identity`, `apps/api/src/identity`. Found by `/ddd-review` during the continuous run of Phases 8–10.

Verdicts: **fixed** · **false positive** (not a problem, reason given) · **later** (real, not worth fixing now; when to revisit).

| # | Finding | Verdict |
|---|---|---|
| 1 | `prisma-identity.repositories.ts` maps rows to `User` inline (the `Invitation` mapping went in slice 8f) instead of in a `mappers.ts` like the other contexts (checklist 9). Two tiny tables, no shared mapping yet. | later: move to `identity/infrastructure/mappers.ts` when a third mapping or a second user of these mappings appears |
| 2 | Every request in firebase mode reads `app_user` once (SignIn). Fine for a handful of users. | later: cache the provider id → user id in memory if request times matter (revisit at Checkpoint 10) |

# Backlog

Ideas agreed for later. Not v1 unless moved.

| ID | Idea | Context | Source |
|---|---|---|---|
| B-01 | "Remove all empty tags" action | Card Library | 2026-10-20 (TAG-04) |
| B-02 | Images and audio on cards | Card Library | 2026-10-20 (CARD-03) |
| B-03 | User chooses a tag's color | Card Library | 2026-10-20 (TAG-12) |
| B-04 | Auto-delete trashed cards after 30 days (needs a scheduled job) | Card Library | 2026-10-20 (TRASH-08) |
| B-05 | Owner can allow others to copy a public Quiz Set | Question Bank | 2026-10-22 (QB-03) |
| B-06 | Public cards and tags | Card Library | 2026-10-22 (CARD-04) |
| B-07 | Report / moderation of public Quiz Sets — before any public launch | Question Bank | 2026-10-22 |
| B-08 | Web app | Frontend | 2026-10-22 |
| B-09 | Try AWS Lambda hosting (serverless-express adapter, Neon/RDS, EventBridge for B-04) as a learning project | Infrastructure | 2026-10-22 (H-01) |
| B-10 | ~~Transactional outbox for domain events~~ Done in Phase 6c (ADR-014). Card Library events still only logged. | Cross-cutting | 2026-10-25 (Phase 3 review) |
| B-12 | Quizlet-like study modes (e.g. know / still learning, learn, test, match) | Card Library | 2026-10-25 (STUDY-05) |
| B-13 | Live updates: screens change the moment another device saves (server push) | Mobile | 2026-10-25 (C-44 discussion) |
| B-14 | ~~Streak freeze (keep the streak through a missed day)~~ Modelled as coins, Freeze and Unfreeze (DP-72..DP-83, 2026-12-03) | Daily Practice | 2026-10-31 (DP-06) |
| B-15 | More answer types: fill in the blank, writing, speaking (need grading) | Daily Practice | 2026-10-31 (DP-07) |
| B-16 | Track filters: must also have / must not have tags (e.g. #HSK3 + #grammar − #mock) | Daily Practice | 2026-11-02 (DP-11) |
| B-17 | Import file feature: JSON format, media files next to it, re-import updates by id, removed = out of the pool, 2–6 choices with one correct, optional explanation (proposals I-1..I-6, not decided) | Content Ingestion | 2026-11-02 |
| B-18 | "Practice more" after today's set is finished | Daily Practice | 2026-11-03 (P-7) |
| B-19 | "Reset progress" for a track | Daily Practice | 2026-11-03 |
| B-20 | Detect the same question uploaded twice | Question Bank | 2026-11-03 |
| B-21 | Decide where system-provided content comes from (original, licensed or public domain) before adding any; official IELTS/TOEIC/HSK material belongs to its publishers | Question Bank | 2026-11-03 (Q-12) |
| B-22 | Daily reminder notification (local, works in Expo Go without a paid Apple account) | Mobile | 2026-11-03 (G-6) |
| B-23 | "My notes" page listing all of the user's notes | Daily Practice | 2026-11-06 (R-12) |
| B-24 | ~~Offline app: media files imported with a quiz set~~ Moved into v1 (docs/offline/plan.md O5, ADR-018) | Offline app | 2026-11-28 (O-04, O-05) |
| B-25 | ~~Offline app: import Quizlet cards on the phone~~ Moved into v1 (IMPORT-01..04, docs/offline/plan.md O5) | Offline app | 2026-11-28 (O-05) |
| B-26 | Offline app: backup reminder when the last export is old | Offline app | 2026-11-28 (O-02) |
| B-27 | Offline app: delete a quiz set and its media files on the phone (if QI-06 says later) | Offline app | 2026-11-28 (QI-06) |
| B-28 | "QnA tab" (details from Jackkie to come) | ? | 2026-12-02 (coins interview) |
| B-29 | Push notification "@lan.toeic followed you" (with B-22's push setup) | Social | 2026-12-03 (Q-55) |
| B-30 | ~~Upgrade `firebase-admin` to v14 (possible since the Mac moved to Node 24)~~ Done 2026-12-05: v14.5.1 | Identity (API) | 2026-12-05 (slice 8a) |

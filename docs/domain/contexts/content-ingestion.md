# Content Ingestion

Supporting subdomain. A pipeline, not a rich domain model.

- `confirmed` Questions and answers are extracted from tests and stored.
- Backlog (B-17): a draft → reviewed → published flow, so only published questions reach the pools.
- `draft` An Anti-Corruption Layer converts each source format into Question Bank's model.
- `confirmed` Content comes mostly from users, plus a system-provided set (Q-08).
- `draft` Two flows: users add/import their own tests; the system's set is added by an admin. Origin of system content must be settled first (Q-12).
- Precedent: the old Quizlet import script (`||` between cards, `|` between front and back, tagged with the file name). Reference only.
- `confirmed` (2026-11-28, Jackkie) Offline app: Jackkie imports HSK and TOEIC quiz sets on the phone ("Import quiz set", IMPORT-04), **with their audio and images**, and practises them offline. File: a ZIP with the quiz set JSON (today's seed format) and its media files (ADR-018). How a re-import, a bad file or a missing media file behaves: QI-01..QI-06 (open).
- `confirmed` v1: questions come from a JSON/CSV file Jackkie writes, imported by a script. An in-app Quiz Set editor comes later (Phase 7). (Q-14)

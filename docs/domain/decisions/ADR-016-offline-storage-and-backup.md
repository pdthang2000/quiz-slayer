# ADR-016: Offline storage in SQLite, and one backup format (versioned JSON)

- Date: 2026-11-28
- Status: accepted (written by Claude Code from Jackkie's brief of 2026-11-26; accepted by Jackkie 2026-12-01). Behaviour choices are O-01..O-10 in open-questions.md (provisional answers, 2026-11-28).

## Context
`apps/offline` keeps all data in one SQLite file on the phone (ADR-015). Jackkie's current data lives in Postgres and must reach the phone once, completely (brief decision 5): cards, tags, card–tag links, trashed cards, quiz sets, quizzes, questions, quiz tags, tracks, daily sessions, quiz progress, question notes. Streaks are not stored (ADR-013): they come back with the daily sessions. This is a one-time move: afterwards the phone's data is a fork with no link to Postgres (O-06). The same file format is used for the phone's own Export / Import backup (decision 4). With no server, a backup file is the only second copy of the data.

Expo Go (SDK 58) includes every native module this needs (checked on docs.expo.dev, 2026-11-28, each page shows "Included in Expo Go"): `expo-sqlite`, `expo-file-system`, `expo-document-picker`, `expo-sharing`, `expo-crypto`.

## Decision

### Storage on the phone
- One database file opened with `expo-sqlite` (`openDatabaseAsync('quizslayer.db')`), `PRAGMA foreign_keys = ON`, WAL journal.
- Schema migrations: ordered SQL scripts in the offline app's SQLite wrapper (`apps/offline/src/infrastructure/sqlite/`), applied at app start; the schema version is `PRAGMA user_version`. Migrations are additive like the Postgres ones; one that drops data needs Jackkie first (CLAUDE.md).
- The tables mirror the Prisma models one to one (same table and column names), so mappers, contract tests and the backup line up:

| Postgres | SQLite |
|---|---|
| `uuid` | `TEXT` (lowercase, as generated) |
| enum (`card_state`, `quiz_kind`, …) | `TEXT` with a `CHECK (x IN (...))` |
| `timestamp(3)` (UTC) | `TEXT` ISO-8601 UTC with milliseconds, `2026-11-28T09:15:00.000Z`. Text order = time order. |
| `date` (`day`, `last_answered_on`, `mistake_due_on`) | `TEXT` `YYYY-MM-DD` (already how the domain compares days, ADR-013) |
| `text[]`, `uuid[]`, `quiz_kind[]` | `TEXT` holding a JSON array |
| `jsonb` (`quizzes`, `answers`, `payload`) | `TEXT` holding JSON |
| unique / composite foreign keys / cascades | the same constraints (TAG-03, CARD-04, TAG-06, TRASH-05, DP-01) |
| `CHECK (name IS NFC NORMALIZED)` (ADR-003) | dropped: SQLite has no NFC function. The domain still normalizes (TAG-01); it was a backstop only |

- Two read behaviours use Postgres functions today and are redone in the adapter (contract tests compare both, ADR-015):
  - READ-03 accent-insensitive search uses `unaccent(lower(...))`. SQLite has neither. The card row gets two extra columns, `front_folded` and `back_folded`, written by the repository with one `fold()` function (lowercase, NFD, drop combining marks, plus the letters NFD does not split, e.g. `đ → d`, `ł → l`). The query uses `LIKE ... ESCAPE`. Test vectors come from the Postgres side (`động vật`, `Đà Nẵng`, `学生`).
  - READ-04 / READ-06 order tags with the ICU collation `und-x-icu`; question tags with `lower(name)`. SQLite's `lower()` is ASCII only and `expo-sqlite` has no custom collations, so these lists are sorted in the adapter with `Intl.Collator('und', { sensitivity: 'base' })`, then id. Tag lists are loaded whole anyway (UI-02).

### The user on the phone
- The offline app has one local user. Its id is stored in a `meta` table. A fresh install without an import uses the demo user id `00000000-0000-4000-8000-000000000001` (the API's `DEMO_USER_ID`); importing a backup into an empty app adopts the backup's user id, so every `user_id` column stays as it was.
- System content (Quiz Sets with `owner_user_id` NULL, QB-10) stays System.

### Backup format v1: `backup.json` (inside a ZIP with the media files, ADR-018)
```jsonc
{
  "format": "quizslayer-backup",
  "formatVersion": 1,
  "exportedAt": "2026-11-28T09:15:00.000Z",     // from the Clock port
  "userId": "00000000-0000-4000-8000-000000000001",
  "counts": { "cards": 812, "tags": 64, "cardTags": 1900, "quizSets": 2, "quizzes": 41, "questions": 50,
              "quizTags": 90, "tracks": 1, "dailySessions": 23, "quizProgress": 41, "questionNotes": 7, "outboxEvents": 0 },
  "data": {
    "cards":         [{ "id", "userId", "front", "back", "state", "trashedAt", "version", "createdAt", "updatedAt" }],
    "tags":          [{ "id", "userId", "name", "color", "version", "createdAt" }],
    "cardTags":      [{ "cardId", "tagId", "userId" }],
    "quizSets":      [{ "id", "ownerUserId", "name", "visibility", "createdAt" }],
    "quizzes":       [{ "id", "quizSetId", "externalId", "kind", "passage", "audioUrl", "position" }],
    "questions":     [{ "id", "quizId", "externalId", "position", "text", "imageUrl", "audioUrl", "choices", "correctChoice", "explanation" }],
    "quizTags":      [{ "quizId", "name" }],
    "tracks":        [{ "id", "userId", "tagName", "kinds", "dailySize", "state", "version", "createdAt" }],
    "dailySessions": [{ "id", "userId", "trackId", "day", "timeZone", "startedAt", "tagName", "dailySize",
                        "quizIds", "quizzes", "answers", "savedAsCard", "finishedAt", "version" }],
    "quizProgress":  [{ "userId", "quizId", "lastAnsweredOn", "lastAnsweredAt", "lastSessionId", "mistakeStage", "mistakeDueOn", "version" }],
    "questionNotes": [{ "userId", "questionId", "text", "version", "updatedAt" }],
    "outboxEvents":  [{ "id", "type", "payload", "occurredAt", "attempts", "lastError", "nextAttemptAt" }]   // undelivered only
  }
}
```
- Field names are the Prisma field names. Values are the stored values, nothing derived: ids, versions, `state` + `trashedAt` (Trash), `finishedAt` (streaks), the session snapshots (`quizzes`, `answers`) as JSON, timestamps as ISO-8601 UTC with milliseconds, days as `YYYY-MM-DD`, NULL as `null`. The `*_folded` columns are not exported; import recomputes them.
- **Deterministic**: tables in the order above, rows sorted by primary key, keys in the order above. Same data + same clock → the same bytes. That is what makes "export → import → export gives the same file" a byte comparison.
- **Outbox**: only undelivered events are carried, so a `QuizAnswered` not yet applied to `QuizProgress` is applied after import (at least once, idempotent, ADR-014). Delivered rows are history and stay behind.
- **Ownership check on import**: every `userId` equals the header's `userId`; every `ownerUserId` is that id or `null`. Anything else is refused.
- **Upgrades**: a newer app reads every older `formatVersion` (upgrade code per version); an older app refuses a newer file with a clear message.

### Import
- Reads the file, checks format, version, counts, ownership, shapes (enums, JSON fields, references between tables), then inserts every row in **one transaction**. Any failure rolls back; the phone is unchanged.
- Rows are inserted by the backup importer in the offline app's SQLite wrapper, not through aggregate methods. This is an exception to "no writes behind an aggregate's back" (CLAUDE.md): a restore copies data that already passed the domain rules when it was written, and replaying it through commands would lose ids, versions and timestamps (decision 5 says no loss). The importer is the only place allowed to do this; the exception is recorded here and needs Jackkie's confirmation.
- Whether import may replace existing data, and what the user sees, is O-01.

### Export
- Phone: the exporter reads every table in one read transaction, writes the file to the cache directory with `expo-file-system`, and hands it to the share sheet (`expo-sharing`). Import picks a file with `expo-document-picker`. Where the file goes and what it is called: O-02.
- Server (one-time migration, O6): the API writes the format with its own small types and never imports `apps/offline`; a golden file in `docs/` keeps both sides equal. `pnpm --filter @quizslayer/api backup:export --out <file>` reads Postgres in one read-only transaction through a `PrismaBackupExporter` in `apps/api` infrastructure. It refuses if the database holds more than one user's rows (other than System content), because the file holds one user.

## Options considered
| | Versioned JSON (chosen) | Copy of the SQLite file |
|---|---|---|
| Postgres → phone | Postgres exporter writes JSON | the server must build a SQLite file with the phone's schema, which would tie the API to the offline app's storage |
| Tied to the schema | no: the format has its own version | yes: an old file needs the phone's migrations run on it |
| Check before import | easy: parse, validate, count | open it, run checks in SQL |
| Round-trip test | byte comparison of two JSON files | compare table by table |
| Readable by Jackkie | yes | needs a SQLite viewer |
| Phone work | read all tables, write a string | close or checkpoint the DB, copy the file |
| Size | larger (~1 KB per quiz snapshot, ≈ 11 MB per year at 3 tracks × 10 quizzes a day) | smaller |
- The size is the cost of JSON. 11 MB a year parses on a phone in well under a second; if it grows, a later format version can gzip the file.

## Consequences
- The backup is the only copy outside the phone. Settings → Backup shows when the last export was made; reminders and automatic backups are not in v1 (O-02).
- The file is plain text, including notes and cards. Anyone who gets the file can read it (O-02).
- Every schema change on either side updates the backup format (or its upgrade code) in the same commit, with a round-trip test.
- Media fields are carried as text (`media:` references or URLs). The media files themselves travel next to `backup.json` in the backup ZIP (ADR-018).

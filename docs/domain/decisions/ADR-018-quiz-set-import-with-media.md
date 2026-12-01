# ADR-018: Quiz set import with audio and images on the phone

- Date: 2026-11-28
- Status: accepted (technical design by Claude Code; accepted by Jackkie 2026-12-01). The behaviour around it is QI-01..QI-08 in open-questions.md.

## Context
Jackkie decided (2026-11-28) that the offline app imports HSK and TOEIC quiz sets on the phone **with their audio**, and that he practises them with no internet (IMPORT-04, content-ingestion.md). TOEIC listening is most of the test: a full test has ~45 minutes of audio (≈ 40 MB as MP3). Today a question or group only holds a text field (`audioUrl`, `imageUrl`) that the online app loads from the network; the seed has no media.

Constraints: Expo Go (no custom native modules, ADR-012), and phone memory: a 40–100 MB file must never be held in JS memory whole.

## Decision

### The file: one ZIP per quiz set
```
toeic-test-1.zip
  quiz-set.json        today's import format (apps/api/prisma/seed/questions/hsk4-sample.json)
  media/p1-01.jpg
  media/p3-32.mp3
```
- `quiz-set.json` keeps the existing format (`quizSet`, `tags`, `quizzes`, per quiz or question `audio` / `image`). A media field holds a path inside the ZIP: `"audio": "media/p3-32.mp3"`.
- A `.json` file alone is accepted when it names no media (HSK reading sets).
- Accepted media types and what happens with a bad file: QI-03, QI-05.

### Unzipping in Expo Go
- `fflate` (pure JavaScript, no native code, so it runs in Expo Go) in streaming mode: the ZIP is read in 1 MB chunks through `expo-file-system`'s `File` / `FileHandle`, and each entry is written to disk chunk by chunk. Memory stays around a few MB whatever the ZIP size.
- MP3 and images are already compressed; files zipped with "store" (no compression) unzip fastest. Both are accepted.
- Phase O0 checks this on the iPhone with a 100 MB ZIP before anything is built on it.

### Where media lives on the phone
- `Paths.document/media/<quizSetId>/<path in the ZIP>`, e.g. `…/media/3f2a…/media/p3-32.mp3`. Per quiz set, so a re-import replaces one folder and nothing is shared between sets.
- The database stores a local reference in the existing fields: `audioUrl = "media:3f2a…/media/p3-32.mp3"`. The domain does not change (it stores and copies a string, as today). The screens resolve `media:` to a file URI and play it with `expo-audio` (already used by `apps/mobile`); an `http(s):` value is loaded from the network as before. When neither loads, the screen shows "Audio not available" and answering still works.
- The daily session snapshot copies the reference, as it copies every field today (QB-04), so History still plays the audio.

### Import steps (one queue job, ADR-017)
1. Unzip into a staging folder `media/.staging-<importId>/`.
2. Check `quiz-set.json` and that every named media file is in staging (QI-03).
3. Run the shared `ImportQuizSet` use case on SQLite, with media fields rewritten to `media:` references (one transaction, as on the server).
4. Rename staging to `media/<quizSetId>/` (replacing the old folder on a re-import).
- A crash between 3 and 4 leaves a staging folder: at app start, a staging folder whose quiz set exists is finished (step 4), any other is deleted. A media folder with no quiz set is deleted too.

### Backups carry the media
- The backup (ADR-016) becomes a ZIP: `backup.json` (the format of ADR-016, unchanged) plus `media/<quizSetId>/…`. Written with `fflate` streaming and "store", with fixed entry times, so the same data gives the same file.
- Import of a backup restores `media/` the same way (staging, then rename after the database commit).
- The one-time Postgres export writes a ZIP with `backup.json` and no media (Postgres has none).
- Round-trip test: `backup.json` byte-identical, and every media file byte-identical (compared by SHA-256).

## Options considered
- **Pick several files at once** (the JSON + every MP3 through the document picker, `multiple: true`): no unzip at all, files copied natively. But 40 files picked by hand each time, easy to miss one; a ZIP is one file to AirDrop.
- **A native unzip module** (`react-native-zip-archive`): fast, but not in Expo Go (ADR-012 would need a development build).
- **Media inside the JSON as base64**: one file, but ~33 % bigger and the whole thing must be parsed in memory.
- **Download media from URLs at import time**: needs the internet and a place hosting the files.
- **Content-addressed storage** (`media/<sha256>.mp3`, shared between sets): saves space when two sets share audio, rare here; hashing 40 MB in JS is slow.

## Consequences
- Backups grow with audio: ~40 MB per full TOEIC test. Settings → Backup shows the size before sharing (QI-07).
- `fflate` becomes a dependency of `apps/offline`.
- Deleting a quiz set (and its folder) is not in v1 (QI-06).
- The `/quizlet-import` dev tool and a future quiz-set builder on the Mac write files; the phone never needs the internet.

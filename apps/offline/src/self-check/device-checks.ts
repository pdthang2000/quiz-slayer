import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Crypto from 'expo-crypto';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import { strToU8 } from 'fflate';
import { checkAsync, type CheckResult } from './types';
import { filler, Fnv1a, sineWav } from './test-bytes';
import { unzip, writeZip, type ByteSink, type ByteSource } from './zip-stream';

// Phase O0: the native modules the offline app needs, checked in Expo Go on the phone.

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MB = 1024 * 1024;
const ZIP_FILLER_BYTES = 100 * MB;

type HermesStats = { js_heapSize?: number; js_allocatedBytes?: number };

/** Hermes' heap size in bytes, when the engine reports it. */
function heapBytes(): number | undefined {
  const hermes = (globalThis as { HermesInternal?: { getInstrumentedStats?: () => HermesStats } })
    .HermesInternal;
  return hermes?.getInstrumentedStats?.().js_heapSize;
}

function fileSink(file: File, hash?: Fnv1a): ByteSink {
  file.create({ intermediates: true, overwrite: true });
  const handle = file.open(FileMode.WriteOnly);
  return {
    write: (bytes) => {
      hash?.add(bytes);
      handle.writeBytesSync(bytes);
    },
    close: () => handle.close(),
  };
}

function fileSource(file: File): ByteSource & { close(): void } {
  const handle = file.open(FileMode.ReadOnly);
  return { read: (max) => handle.readBytes(max), close: () => handle.close() };
}

export async function runDeviceChecks(onStep: (step: string) => void): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  const dir = Paths.cache;
  const leftover = new Directory(dir, 'self-check');
  if (leftover.exists) leftover.delete();
  const zipFile = new File(dir, 'self-check', 'self-check.zip');
  const wavOut = new File(dir, 'self-check', 'out', 'media', 'tone.wav');

  onStep('expo-crypto');
  results.push(
    await checkAsync('randomUUID', 'ADR-015 IdGenerator', async () => {
      const a = Crypto.randomUUID();
      const b = Crypto.randomUUID();
      return { ok: UUID_V4.test(a) && a !== b, detail: a };
    }),
  );

  onStep('expo-sqlite');
  results.push(
    await checkAsync('SQLite BEGIN / ROLLBACK / COMMIT', 'ADR-016, ADR-017', async () => {
      const db = await SQLite.openDatabaseAsync('self-check.db');
      try {
        await db.execAsync('DROP TABLE IF EXISTS t; CREATE TABLE t (id TEXT PRIMARY KEY, data TEXT NOT NULL);');
        await db.execAsync('BEGIN IMMEDIATE');
        await db.runAsync('INSERT INTO t VALUES (?, ?)', 'a', '["x"]');
        await db.execAsync('ROLLBACK');
        const afterRollback = await db.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM t');
        await db.execAsync('BEGIN IMMEDIATE');
        await db.runAsync('INSERT INTO t VALUES (?, ?)', 'b', '["x","y"]');
        await db.execAsync('COMMIT');
        const row = await db.getFirstAsync<{ n: number; len: number; v: string }>(
          'SELECT count(*) AS n, json_array_length(max(data)) AS len, sqlite_version() AS v FROM t',
        );
        const ok = afterRollback?.n === 0 && row?.n === 1 && row?.len === 2;
        return { ok, detail: `rollback→${afterRollback?.n}, commit→${row?.n}, JSON ${row?.len}, SQLite ${row?.v}` };
      } finally {
        await db.closeAsync();
        await SQLite.deleteDatabaseAsync('self-check.db');
      }
    }),
  );

  onStep('write a 100 MB ZIP');
  const fillerHashIn = new Fnv1a();
  const wav = sineWav(2);
  results.push(
    await checkAsync('Write 100 MB ZIP in chunks', 'ADR-018 backups', async () => {
      const started = Date.now();
      await writeZip(
        [
          { name: 'quiz-set.json', chunks: () => [strToU8('{"quizSet":"Self-check"}')] },
          { name: 'media/tone.wav', chunks: () => [wav] },
          {
            name: 'media/filler.bin',
            chunks: function* () {
              for (const chunk of filler(ZIP_FILLER_BYTES)) {
                fillerHashIn.add(chunk);
                yield chunk;
              }
            },
          },
        ],
        fileSink(zipFile),
      );
      const size = zipFile.size;
      return {
        ok: size > ZIP_FILLER_BYTES,
        detail: `${(size / MB).toFixed(1)} MB in ${((Date.now() - started) / 1000).toFixed(1)} s`,
      };
    }),
  );

  onStep('unzip it in 1 MB chunks');
  results.push(
    await checkAsync('Unzip 100 MB, flat memory', 'ADR-018 import', async () => {
      const fillerHashOut = new Fnv1a();
      const base = heapBytes();
      let peak = base ?? 0;
      const started = Date.now();
      const source = fileSource(zipFile);
      let entries;
      try {
        entries = await unzip(
          source,
          (name) => {
            const out = new File(dir, 'self-check', 'out', ...name.split('/'));
            return fileSink(out, name === 'media/filler.bin' ? fillerHashOut : undefined);
          },
          { onChunk: () => (peak = Math.max(peak, heapBytes() ?? 0)) },
        );
      } finally {
        source.close();
      }
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      const sameBytes = fillerHashOut.hex() === fillerHashIn.hex();
      const growthMb = base === undefined ? undefined : (peak - base) / MB;
      const memoryOk = growthMb === undefined || growthMb < 40;
      return {
        ok: entries.length === 3 && sameBytes && wavOut.size === wav.length && memoryOk,
        detail:
          `${entries.length} files, ${seconds} s, bytes ${sameBytes ? 'identical' : 'DIFFER'}, ` +
          (growthMb === undefined ? 'heap not reported' : `heap +${growthMb.toFixed(1)} MB`),
      };
    }),
  );

  onStep('play the unzipped tone');
  results.push(
    await checkAsync('Play audio from a file', 'ADR-018, DP-25', async () => {
      await setAudioModeAsync({ playsInSilentMode: true });
      const player = createAudioPlayer({ uri: wavOut.uri });
      try {
        const loaded = await waitFor(() => player.isLoaded && player.duration > 0, 5000);
        if (!loaded) return { ok: false, detail: 'did not load in 5 s' };
        player.play();
        const moving = await waitFor(() => player.currentTime > 0.2, 3000);
        player.pause();
        return { ok: moving, detail: `duration ${player.duration.toFixed(1)} s, played to ${player.currentTime.toFixed(1)} s` };
      } finally {
        player.remove();
      }
    }),
  );

  onStep('clean up');
  const work = new Directory(dir, 'self-check');
  if (work.exists) work.delete();
  return results;
}

async function waitFor(condition: () => boolean, timeoutMs: number): Promise<boolean> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return condition();
}

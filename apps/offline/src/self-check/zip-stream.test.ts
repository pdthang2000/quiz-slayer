import { strFromU8, strToU8, zipSync } from 'fflate';
import { filler, Fnv1a, sineWav } from './test-bytes';
import { unzip, writeZip, type ByteSink, type ByteSource } from './zip-stream';

const MB = 1024 * 1024;

function memorySink(into: Uint8Array[]): ByteSink & { closed: boolean } {
  const sink = { closed: false, write: (b: Uint8Array) => void into.push(b.slice()), close: () => void (sink.closed = true) };
  return sink;
}

function memorySource(bytes: Uint8Array): ByteSource & { biggestRead: number } {
  let offset = 0;
  const source = {
    biggestRead: 0,
    read: async (max: number) => {
      const chunk = bytes.subarray(offset, offset + max);
      offset += chunk.length;
      source.biggestRead = Math.max(source.biggestRead, chunk.length);
      return chunk;
    },
  };
  return source;
}

const join = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

describe('streaming ZIP (ADR-018)', () => {
  it('writes and reads back an 8 MB entry chunk by chunk, bytes unchanged', async () => {
    const zipParts: Uint8Array[] = [];
    const hashIn = new Fnv1a();
    const wav = sineWav(0.5);
    const zipSink = memorySink(zipParts);
    await writeZip(
      [
        { name: 'quiz-set.json', chunks: () => [strToU8('{"quizSet":"T"}')] },
        { name: 'media/tone.wav', chunks: () => [wav] },
        {
          name: 'media/filler.bin',
          chunks: function* () {
            for (const c of filler(8 * MB)) {
              hashIn.add(c);
              yield c;
            }
          },
        },
      ],
      zipSink,
    );
    expect(zipSink.closed).toBe(true);

    const files = new Map<string, Uint8Array[]>();
    const source = memorySource(join(zipParts));
    const entries = await unzip(source, (name) => memorySink(files.set(name, []).get(name)!), {
      chunkSize: MB,
    });

    expect(source.biggestRead).toBeLessThanOrEqual(MB);
    expect(entries.map((e) => e.name)).toEqual(['quiz-set.json', 'media/tone.wav', 'media/filler.bin']);
    expect(strFromU8(join(files.get('quiz-set.json')!))).toBe('{"quizSet":"T"}');
    expect(join(files.get('media/tone.wav')!)).toEqual(wav);
    const hashOut = new Fnv1a();
    files.get('media/filler.bin')!.forEach((c) => hashOut.add(c));
    expect(hashOut.hex()).toBe(hashIn.hex());
  }, 60_000);

  it('reads a ZIP made by another tool, with stored and deflated entries and a folder', async () => {
    const made = zipSync({
      'quiz-set.json': [strToU8('{"a":1}'), { level: 6 }],
      'media/': {},
      'media/p3-32.mp3': [new Uint8Array([1, 2, 3, 4]), { level: 0 }],
    });
    const files = new Map<string, Uint8Array[]>();
    const entries = await unzip(memorySource(made), (name) => memorySink(files.set(name, []).get(name)!));
    expect(entries.map((e) => e.name).sort()).toEqual(['media/p3-32.mp3', 'quiz-set.json']);
    expect(join(files.get('media/p3-32.mp3')!)).toEqual(new Uint8Array([1, 2, 3, 4]));
  });

  // O5 turns "no entries" into "This file is not a quiz set." (QI-08); here it only must not crash.
  it('finds no entries in a file that is not a ZIP', async () => {
    const files: Uint8Array[] = [];
    await expect(
      unzip(memorySource(strToU8('not a zip at all, just text')), () => memorySink(files)),
    ).resolves.toEqual([]);
  });
});

describe('test bytes', () => {
  it('builds a valid WAV header', () => {
    const wav = sineWav(1, 440, 8000);
    expect(strFromU8(wav.subarray(0, 4))).toBe('RIFF');
    expect(strFromU8(wav.subarray(8, 12))).toBe('WAVE');
    expect(wav.length).toBe(44 + 8000 * 2);
  });

  it('gives the same filler every run', () => {
    const a = new Fnv1a();
    const b = new Fnv1a();
    for (const c of filler(3 * MB)) a.add(c);
    for (const c of filler(3 * MB)) b.add(c);
    expect(a.hex()).toBe(b.hex());
  });
});

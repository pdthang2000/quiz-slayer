import { Unzip, UnzipInflate, Zip, ZipDeflate } from 'fflate';

// ADR-018: ZIPs are written and read in small chunks, so a 100 MB file never sits in JS memory.
// The byte source and sink are interfaces: on the phone they wrap expo-file-system FileHandles,
// in Jest they are in-memory arrays.

/** Returns up to `max` bytes; an empty array means the end. */
export interface ByteSource {
  read(max: number): Promise<Uint8Array>;
}

export interface ByteSink {
  write(bytes: Uint8Array): void;
  close(): void;
}

export type ZipEntry = {
  name: string;
  /** Produces the entry's bytes chunk by chunk. */
  chunks: () => Iterable<Uint8Array>;
};

/**
 * Writes `entries` as one ZIP. Level 0 stores the bytes in deflate blocks without compressing,
 * the fastest choice for MP3 and images, which are already compressed.
 */
export async function writeZip(
  entries: ZipEntry[],
  sink: ByteSink,
  level: 0 | 1 = 0,
): Promise<void> {
  let failure: unknown;
  const breathe = () => new Promise((resolve) => setTimeout(resolve, 0)); // keep the screen alive
  const zip = new Zip((err, data, final) => {
    if (err) failure = err;
    else sink.write(data);
    if (final) sink.close();
  });
  for (const entry of entries) {
    const file = new ZipDeflate(entry.name, { level });
    zip.add(file);
    let previous: Uint8Array | undefined;
    for (const chunk of entry.chunks()) {
      if (previous) {
        file.push(previous);
        await breathe();
      }
      previous = chunk;
    }
    file.push(previous ?? new Uint8Array(0), true);
    if (failure) throw failure;
  }
  zip.end();
  if (failure) throw failure;
}

export type UnzippedEntry = { name: string; size: number };

/**
 * Reads a ZIP from `source` `chunkSize` bytes at a time and writes each entry to the sink
 * `open(name)` returns. Directory entries (names ending in "/") are skipped.
 */
export async function unzip(
  source: ByteSource,
  open: (name: string) => ByteSink,
  options: { chunkSize?: number; onChunk?: (bytesRead: number) => void } = {},
): Promise<UnzippedEntry[]> {
  const chunkSize = options.chunkSize ?? 1024 * 1024;
  const done: UnzippedEntry[] = [];
  let failure: unknown;
  const unzipper = new Unzip((file) => {
    if (file.name.endsWith('/')) return;
    const sink = open(file.name);
    let size = 0;
    file.ondata = (err, data, final) => {
      if (err) {
        failure = err;
        return;
      }
      sink.write(data);
      size += data.length;
      if (final) {
        sink.close();
        done.push({ name: file.name, size });
      }
    };
    file.start();
  });
  unzipper.register(UnzipInflate);

  let read = 0;
  for (;;) {
    const chunk = await source.read(chunkSize);
    if (chunk.length === 0) {
      unzipper.push(new Uint8Array(0), true);
      break;
    }
    read += chunk.length;
    unzipper.push(chunk);
    if (failure) throw failure;
    options.onChunk?.(read);
  }
  if (failure) throw failure;
  return done;
}

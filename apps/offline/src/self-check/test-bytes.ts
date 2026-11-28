// Test content for the Self-check: a playable tone and a large filler file, generated in code so
// the check needs no asset and no download.

/** A mono 16-bit PCM WAV file with a sine tone. */
export function sineWav(seconds: number, hz = 440, sampleRate = 22050): Uint8Array {
  const samples = Math.round(seconds * sampleRate);
  const bytes = new Uint8Array(44 + samples * 2);
  const view = new DataView(bytes.buffer);
  const ascii = (offset: number, text: string) =>
    [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  ascii(36, 'data');
  view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    view.setInt16(44 + i * 2, Math.round(Math.sin((2 * Math.PI * hz * i) / sampleRate) * 0x2000), true);
  }
  return bytes;
}

/** `totalBytes` of pseudo-random filler, `chunkBytes` at a time, the same every run. */
export function* filler(totalBytes: number, chunkBytes = 1024 * 1024): Generator<Uint8Array> {
  let state = 0x9e3779b9;
  for (let left = totalBytes; left > 0; left -= chunkBytes) {
    const chunk = new Uint8Array(Math.min(chunkBytes, left));
    for (let i = 0; i < chunk.length; i++) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      chunk[i] = state & 0xff;
    }
    yield chunk;
  }
}

/** FNV-1a over a stream of chunks: compares a file before zipping and after unzipping. */
export class Fnv1a {
  private hash = 0x811c9dc5;

  add(bytes: Uint8Array): void {
    let h = this.hash;
    for (let i = 0; i < bytes.length; i++) {
      h ^= bytes[i];
      h = Math.imul(h, 0x01000193);
    }
    this.hash = h;
  }

  hex(): string {
    return (this.hash >>> 0).toString(16).padStart(8, '0');
  }
}

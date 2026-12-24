/** One chunk of a WebP: its type, its data, and the byte after it, its padding included. */
export type WebpChunk = { type: string; data: Buffer; end: number };

/**
 * A WebP's chunks, in order, after `RIFF`, its size and `WEBP`. A chunk of odd size is padded to an even one. A guard
 * against file details reads them itself, not through an image library, which may leave some out.
 */
export function webpChunks(webp: Buffer): WebpChunk[] {
  if (webp.toString('latin1', 0, 4) !== 'RIFF' || webp.toString('latin1', 8, 12) !== 'WEBP') throw new Error('not a WebP');
  const chunks: WebpChunk[] = [];
  for (let at = 12; at < webp.length; ) {
    if (at + 8 > webp.length) throw new Error(`a cut-off chunk at byte ${at}`);
    const size = webp.readUInt32LE(at + 4);
    const end = at + 8 + size + (size & 1);
    if (end > webp.length) throw new Error(`a chunk at byte ${at} runs past the end`);
    chunks.push({ type: webp.toString('latin1', at, at + 4), data: webp.subarray(at + 8, at + 8 + size), end });
    at = end;
  }
  return chunks;
}

/**
 * A lossy WebP's width and height. An extended one, which can have alpha, starts with `VP8X`: the canvas's width and
 * height less one, each 24 bits little-endian, after 4 bytes of flags. A simple one has them in the `VP8 ` frame
 * header: a 3-byte frame tag, the start code 9d 01 2a, then each 16 bits little-endian, of which the low 14 bits count.
 */
export function webpSize(webp: Buffer): { width: number; height: number } {
  const chunks = webpChunks(webp);
  const first = chunks[0];
  if (first?.type === 'VP8X') return { width: first.data.readUIntLE(4, 3) + 1, height: first.data.readUIntLE(7, 3) + 1 };
  const frame = chunks.find((chunk) => chunk.type === 'VP8 ');
  if (frame === undefined) throw new Error('no VP8 chunk');
  if (!frame.data.subarray(3, 6).equals(Buffer.from([0x9d, 0x01, 0x2a]))) throw new Error('no VP8 start code');
  return { width: frame.data.readUInt16LE(6) & 0x3fff, height: frame.data.readUInt16LE(8) & 0x3fff };
}

/** A RIFF chunk as bytes: type, little-endian size, data, and a pad byte after data of odd size. */
export function riffChunk(type: string, data: string | Buffer): Buffer {
  const body = Buffer.from(data);
  const head = Buffer.alloc(8);
  head.write(type, 0, 'latin1');
  head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body, Buffer.alloc(body.length & 1)]);
}

/** A whole WebP file around these chunks. */
export function webpFile(...chunks: Buffer[]): Buffer {
  const body = Buffer.concat([Buffer.from('WEBP', 'latin1'), ...chunks]);
  const head = Buffer.alloc(8);
  head.write('RIFF', 0, 'latin1');
  head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}

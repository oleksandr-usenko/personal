import { crc32, deflateSync, inflateSync } from 'node:zlib';

/** One chunk of a PNG: its type, its data, and the byte after its CRC. */
export type PngChunk = { type: string; data: Buffer; end: number };

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * A PNG's chunks, in order, up to and including IEND. A guard against file details reads them itself, not through an
 * image library, which may leave some out.
 */
export function pngChunks(png: Buffer): PngChunk[] {
  if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error('not a PNG');
  const chunks: PngChunk[] = [];
  for (let at = 8; at < png.length; ) {
    if (at + 12 > png.length) throw new Error(`a cut-off chunk at byte ${at}`);
    const length = png.readUInt32BE(at);
    const end = at + 12 + length;
    if (end > png.length) throw new Error(`a chunk at byte ${at} runs past the end`);
    const type = png.toString('latin1', at + 4, at + 8);
    chunks.push({ type, data: png.subarray(at + 8, at + 8 + length), end });
    if (type === 'IEND') break;
    at = end;
  }
  return chunks;
}

/** A PNG's width, height and color type (6 is truecolor with alpha), from IHDR. */
export function pngHeader(png: Buffer): { width: number; height: number; colorType: number } {
  const header = pngChunks(png)[0];
  if (header?.type !== 'IHDR') throw new Error('no IHDR first');
  return { width: header.data.readUInt32BE(0), height: header.data.readUInt32BE(4), colorType: header.data.readUInt8(9) };
}

/**
 * The pixels of an 8-bit truecolor PNG with alpha, four bytes each, as the file stores them: a browser or an image
 * library may drop the color of a clear pixel. Each row is stored as differences from its neighbors to the left, above
 * and above left (the PNG specification's five filters), undone here.
 */
export function pngPixels(png: Buffer): Buffer {
  const { width, height, colorType } = pngHeader(png);
  if (colorType !== 6) throw new Error(`color type ${colorType}, not truecolor with alpha`);
  const chunks = pngChunks(png);
  const [bitDepth, interlace] = [chunks[0]!.data.readUInt8(8), chunks[0]!.data.readUInt8(12)];
  if (bitDepth !== 8) throw new Error(`bit depth ${bitDepth}, not 8`);
  if (interlace !== 0) throw new Error('interlaced');
  const rows = inflateSync(Buffer.concat(chunks.filter((chunk) => chunk.type === 'IDAT').map((chunk) => chunk.data)));
  const stride = width * 4;
  const expected = (stride + 1) * height;
  if (rows.length !== expected) throw new Error(`${rows.length} bytes of image data, not ${expected}`);
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = rows[y * (stride + 1)]!;
    for (let x = 0; x < stride; x++) {
      const at = y * stride + x;
      const left = x >= 4 ? pixels[at - 4]! : 0;
      const up = y > 0 ? pixels[at - stride]! : 0;
      const upLeft = x >= 4 && y > 0 ? pixels[at - stride - 4]! : 0;
      const guess = [0, left, up, (left + up) >> 1, nearest(left, up, upLeft)][filter];
      if (guess === undefined) throw new Error(`filter ${filter} in row ${y}`);
      pixels[at] = rows[y * (stride + 1) + 1 + x]! + guess;
    }
  }
  return pixels;
}

/** The PNG specification's Paeth predictor: whichever neighbor is nearest to left + up - upLeft. */
function nearest(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const [a, b, c] = [left, up, upLeft].map((value) => Math.abs(estimate - value)) as [number, number, number];
  if (a <= b && a <= c) return left;
  return b <= c ? up : upLeft;
}

/** A chunk as bytes: length, type, data, CRC. */
function pngChunk(type: string, data: string | Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), Buffer.from(data)]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(body.length - 4);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, crc]);
}

/** A 1×1 PNG with a chunk of each of these types between its header and its image data: a fixture, not a picture. */
export function pngWith(types: string[]): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(1, 0);
  header.writeUInt32BE(1, 4);
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk('IHDR', header),
    ...types.map((type) => pngChunk(type, 'Author\0someone')),
    pngChunk('IDAT', Buffer.alloc(2)),
    pngChunk('IEND', ''),
  ]);
}

/**
 * A truecolor PNG with alpha, one row high, of these pixels, four bytes each: a fixture. `header` makes its IHDR say
 * something else, which the image data doesn't follow.
 */
export function pngRow(pixels: number[], header: { width?: number; bitDepth?: number; interlace?: number } = {}): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(header.width ?? pixels.length / 4, 0);
  ihdr.writeUInt32BE(1, 4);
  ihdr.writeUInt8(header.bitDepth ?? 8, 8);
  ihdr.writeUInt8(6, 9);
  ihdr.writeUInt8(header.interlace ?? 0, 12);
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(Buffer.from([0, ...pixels]))),
    pngChunk('IEND', ''),
  ]);
}

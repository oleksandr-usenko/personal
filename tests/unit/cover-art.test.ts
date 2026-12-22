import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The repo is public, so the covers' artwork is committed without file details, like the portrait (portrait.test.ts).
const FOLDER = new URL('../../src/assets/covers/', import.meta.url);
const ART = {
  'professor-pleased.webp': { width: 440, height: 454 },
  'professor-search.webp': { width: 440, height: 454 },
  'slotly.png': { width: 723, height: 609 },
};
const read = (name: string) => readFileSync(new URL(name, FOLDER));

type Chunk = { type: string; data: Buffer; end: number };

/** A PNG's chunks, in order, up to IEND. */
function pngChunks(png: Buffer): Chunk[] {
  if (png.toString('latin1', 1, 4) !== 'PNG') throw new Error('not a PNG');
  const chunks: Chunk[] = [];
  for (let at = 8; at + 12 <= png.length; at = chunks.at(-1)!.end) {
    const end = at + 12 + png.readUInt32BE(at);
    chunks.push({ type: png.toString('latin1', at + 4, at + 8), data: png.subarray(at + 8, end - 4), end });
    if (chunks.at(-1)!.type === 'IEND') break;
  }
  return chunks;
}

/** A WebP's chunks, in order. One of odd size is padded to an even one. */
function webpChunks(webp: Buffer): Chunk[] {
  if (webp.toString('latin1', 0, 4) !== 'RIFF' || webp.toString('latin1', 8, 12) !== 'WEBP') throw new Error('not a WebP');
  const chunks: Chunk[] = [];
  for (let at = 12; at + 8 <= webp.length; at = chunks.at(-1)!.end) {
    const size = webp.readUInt32LE(at + 4);
    chunks.push({ type: webp.toString('latin1', at, at + 4), data: webp.subarray(at + 8, at + 8 + size), end: at + 8 + size + (size & 1) });
  }
  return chunks;
}

const chunksOf = (name: string, bytes: Buffer) => (name.endsWith('.png') ? pngChunks(bytes) : webpChunks(bytes));

/** The chunks an image needs to be drawn. Any other can carry file details: text, EXIF, XMP, a color profile, a date. */
const DRAWN = ['IHDR', 'PLTE', 'tRNS', 'pHYs', 'IDAT', 'IEND', 'VP8X', 'ALPH', 'VP8 '];
const details = (chunks: Chunk[]) => chunks.map((chunk) => chunk.type).filter((type) => !DRAWN.includes(type));

function sizeOf(name: string, chunks: Chunk[]): { width: number; height: number } {
  const head = chunks[0]!.data;
  if (name.endsWith('.png')) return { width: head.readUInt32BE(0), height: head.readUInt32BE(4) };
  return { width: head.readUIntLE(4, 3) + 1, height: head.readUIntLE(7, 3) + 1 };
}

describe("the covers' artwork", () => {
  it('is exactly these files', () => expect(readdirSync(FOLDER).sort()).toEqual(Object.keys(ART)));

  it.each(Object.entries(ART))('%s carries no file details, has its size, and stays small', (name, size) => {
    const bytes = read(name);
    const chunks = chunksOf(name, bytes);
    expect(details(chunks)).toEqual([]);
    expect(chunks.at(-1)!.end, 'nothing after the image').toBe(bytes.length);
    expect(sizeOf(name, chunks)).toEqual(size);
    expect(bytes.length).toBeLessThan(60_000);
  });

  it('would see a text chunk in a PNG and EXIF in a WebP', () => {
    const png = read('slotly.png');
    const text = Buffer.concat([Buffer.from([0, 0, 0, 2]), Buffer.from('tEXthi'), Buffer.alloc(4)]);
    // Right after the signature and IHDR, which take 8 and 25 bytes.
    expect(details(pngChunks(Buffer.concat([png.subarray(0, 33), text, png.subarray(33)])))).toEqual(['tEXt']);
    const exif = Buffer.concat([Buffer.from('EXIF'), Buffer.from([2, 0, 0, 0]), Buffer.from('hi')]);
    expect(details(webpChunks(Buffer.concat([read('professor-search.webp'), exif])))).toEqual(['EXIF']);
  });
});

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { fantasy } from '../../src/data/fantasy';

// The pets' portraits get the portrait's guard (site spec §7.4): small squares of the projects' own art, never the
// full-size sources, with no chunk that can carry file details. Like portrait.test.ts, it reads the files itself.
const FOLDER = new URL('../../src/assets/fantasy/pets/', import.meta.url);
const SIZE = 128;
const MAX_BYTES = 16_000;

const files = () => (existsSync(FOLDER) ? readdirSync(FOLDER).sort() : []);
const read = (name: string) => readFileSync(new URL(name, FOLDER));
const ofType = (extension: string) => files().filter((name) => name.endsWith(extension));

type Chunk = { type: string; data: Buffer; end: number };

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** A PNG's chunks, in order, up to and including IEND: each its type, its data, and the byte after its CRC. */
function pngChunks(png: Buffer): Chunk[] {
  if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error('not a PNG');
  const chunks: Chunk[] = [];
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

/** A WebP's chunks, in order, after `RIFF`, its size and `WEBP`. A chunk of odd size is padded to an even one. */
function webpChunks(webp: Buffer): Chunk[] {
  if (webp.toString('latin1', 0, 4) !== 'RIFF' || webp.toString('latin1', 8, 12) !== 'WEBP') throw new Error('not a WebP');
  const chunks: Chunk[] = [];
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

/** A PNG's width and height, from IHDR. */
function pngSize(png: Buffer): { width: number; height: number } {
  const header = pngChunks(png)[0];
  if (header?.type !== 'IHDR') throw new Error('no IHDR first');
  return { width: header.data.readUInt32BE(0), height: header.data.readUInt32BE(4) };
}

/**
 * A simple lossy WebP's width and height, from the `VP8 ` frame header: a 3-byte frame tag, the start code 9d 01 2a,
 * then the width and the height, each 16 bits little-endian of which the low 14 bits are the size.
 */
function webpSize(webp: Buffer): { width: number; height: number } {
  const frame = webpChunks(webp).find((chunk) => chunk.type === 'VP8 ');
  if (frame === undefined) throw new Error('no VP8 chunk');
  if (!frame.data.subarray(3, 6).equals(Buffer.from([0x9d, 0x01, 0x2a]))) throw new Error('no VP8 start code');
  return { width: frame.data.readUInt16LE(6) & 0x3fff, height: frame.data.readUInt16LE(8) & 0x3fff };
}

/** A PNG chunk as bytes: length, type, data, CRC. */
function pngChunk(type: string, data: string | Buffer = ''): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), Buffer.from(data)]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(body.length - 4);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, crc]);
}

/** A RIFF chunk as bytes: type, little-endian size, data, and a pad byte after data of odd size. */
function riffChunk(type: string, data: string | Buffer): Buffer {
  const body = Buffer.from(data);
  const head = Buffer.alloc(8);
  head.write(type, 0, 'latin1');
  head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body, Buffer.alloc(body.length & 1)]);
}

/** A whole WebP file around these chunks. */
function webpFile(...chunks: Buffer[]): Buffer {
  const body = Buffer.concat([Buffer.from('WEBP', 'latin1'), ...chunks]);
  const head = Buffer.alloc(8);
  head.write('RIFF', 0, 'latin1');
  head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}

describe("the pets' portraits", () => {
  it('has a file for every portrait the data names, and no other', () => {
    const named = fantasy.mounts.flatMap((entry) => (entry.portrait === undefined ? [] : [entry.portrait]));
    expect(named.length).toBeGreaterThan(0);
    expect(files()).toEqual([...named].sort());
  });

  it('keeps the PNGs bare', () => {
    expect(ofType('.png').length).toBeGreaterThan(0);
    for (const name of ofType('.png')) {
      const png = read(name);
      const chunks = pngChunks(png);
      const types = chunks.map((chunk) => chunk.type);
      expect(types[0], name).toBe('IHDR');
      expect(types.at(-1), name).toBe('IEND');
      expect(types.filter((type) => !['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND'].includes(type)), name).toEqual([]);
      // Nothing hides after IEND.
      expect(chunks.at(-1)!.end, name).toBe(png.length);
    }
  });

  it('keeps the WebPs bare', () => {
    expect(ofType('.webp').length).toBeGreaterThan(0);
    for (const name of ofType('.webp')) {
      const webp = read(name);
      expect(webp.readUInt32LE(4), name).toBe(webp.length - 8);
      // A simple lossy WebP: no VP8X, so no room for a profile or metadata.
      expect(webpChunks(webp).map((chunk) => chunk.type), name).toEqual(['VP8 ']);
    }
  });

  it('is a small square sized for the ring', () => {
    expect(files().length).toBeGreaterThan(0);
    for (const name of files()) {
      const bytes = read(name);
      const size = name.endsWith('.png') ? pngSize(bytes) : webpSize(bytes);
      expect(size, name).toEqual({ width: SIZE, height: SIZE });
      expect(bytes.length, name).toBeLessThan(MAX_BYTES);
    }
  });

  it('would see the chunks that carry file details', () => {
    const header = Buffer.alloc(13);
    header.writeUInt32BE(1, 0);
    header.writeUInt32BE(1, 4);
    const details = ['tEXt', 'iTXt', 'zTXt', 'eXIf', 'iCCP', 'tIME'];
    const png = Buffer.concat([
      PNG_SIGNATURE,
      pngChunk('IHDR', header),
      ...details.map((type) => pngChunk(type, 'Author\0someone')),
      pngChunk('IDAT', Buffer.alloc(2)),
      pngChunk('IEND'),
    ]);
    expect(pngChunks(png).map((chunk) => chunk.type)).toEqual(['IHDR', ...details, 'IDAT', 'IEND']);

    const frame = Buffer.from([0, 0, 0, 0x9d, 0x01, 0x2a, 1, 0, 1, 0]);
    const webp = webpFile(
      riffChunk('VP8X', Buffer.alloc(10)),
      riffChunk('ICCP', 'profile'),
      riffChunk('VP8 ', frame),
      riffChunk('EXIF', 'Artist\0someone'),
      riffChunk('XMP ', '<x:xmpmeta/>'),
    );
    expect(webpChunks(webp).map((chunk) => chunk.type)).toEqual(['VP8X', 'ICCP', 'VP8 ', 'EXIF', 'XMP ']);
    expect(webpSize(webp)).toEqual({ width: 1, height: 1 });
  });
});

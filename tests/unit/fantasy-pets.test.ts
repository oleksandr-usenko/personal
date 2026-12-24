import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fantasy } from '../../src/data/fantasy';
import { pngChunks, pngHeader, pngWith } from '../helpers/png';
import { riffChunk, webpChunks, webpFile, webpSize } from '../helpers/webp';

// The pets' portraits get the portrait's guard (site spec §7.4): small squares of the projects' own art and of
// Orpheus's photo, never the full-size sources, with no chunk that can carry file details. Like portrait.test.ts, it
// reads the files itself.
const FOLDER = new URL('../../src/assets/fantasy/pets/', import.meta.url);
const SIZE = 128;
const MAX_BYTES = 16_000;

const files = () => (existsSync(FOLDER) ? readdirSync(FOLDER).sort() : []);
const read = (name: string) => readFileSync(new URL(name, FOLDER));
const ofType = (extension: string) => files().filter((name) => name.endsWith(extension));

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
      const { width, height } = name.endsWith('.png') ? pngHeader(bytes) : webpSize(bytes);
      expect({ width, height }, name).toEqual({ width: SIZE, height: SIZE });
      expect(bytes.length, name).toBeLessThan(MAX_BYTES);
    }
  });

  it('would see the chunks that carry file details', () => {
    const details = ['tEXt', 'iTXt', 'zTXt', 'eXIf', 'iCCP', 'tIME'];
    expect(pngChunks(pngWith(details)).map((chunk) => chunk.type)).toEqual(['IHDR', ...details, 'IDAT', 'IEND']);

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

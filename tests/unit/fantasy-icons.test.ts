import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fantasy } from '../../src/data/fantasy';
import { ICONS, type IconId } from '../../src/data/fantasy-icons';
import { riffChunk, webpChunks, webpFile, webpSize } from '../helpers/webp';

// The sheet's icons are the site's own painted pictures, one file each (site spec §7.5). A page asks for them at up to
// three times their frame, and Astro drops a size its source is too small for without a word, so the sizes are held here.
const DIR = new URL('../../src/assets/fantasy/icons/', import.meta.url);
const read = (id: IconId) => readFileSync(new URL(`${id}.webp`, DIR));

/** The mounts tab's centrepiece: a cut-out on the backdrop. Every other icon is a square that fills a frame. */
const EMBLEM = 'horseshoe';
const FRAMED = ICONS.filter((id) => id !== EMBLEM);

describe('the painted icons', () => {
  it('names the 23 icons', () => {
    expect(ICONS).toEqual([
      ...['headset', 'locket', 'pager', 'chair', 'hoodie', 'shirt', 'tabard', 'wrist-rest'],
      ...['mouse', 'belt', 'sweatpants', 'slippers'],
      ...['wedding-ring', 'vite-band', 'duck', 'glasses', 'keyboard', 'tome'],
      ...['espresso', 'tower', 'notebook', 'console', 'horseshoe'],
    ]);
  });

  it('has a file for every icon, and nothing else in the folder', () => {
    expect(readdirSync(DIR).sort()).toEqual(ICONS.map((id) => `${id}.webp`).sort());
  });

  it('uses every icon', () => {
    const used: IconId[] = [
      ...fantasy.gear.map((item) => item.icon),
      fantasy.header.buff.icon,
      ...fantasy.mounts.flatMap((entry) => (entry.icon === undefined ? [] : [entry.icon])),
    ];
    // The emblem belongs to the mounts page, not to an item.
    expect(ICONS.filter((id) => !used.includes(id))).toEqual([EMBLEM]);
  });

  it("keeps each framed icon a bare square, with three pixels for each of the largest frame's", () => {
    for (const id of FRAMED) {
      const webp = read(id);
      expect(webp.readUInt32LE(4), id).toBe(webp.length - 8);
      // A simple lossy WebP: no VP8X, so no room for alpha, a profile or metadata.
      expect(webpChunks(webp).map((chunk) => chunk.type), id).toEqual(['VP8 ']);
      expect(webpSize(webp), id).toEqual({ width: 256, height: 256 });
      expect(webp.length, id).toBeLessThan(24_000);
    }
  });

  it('keeps the emblem a bare cut-out', () => {
    const webp = read(EMBLEM);
    const chunks = webpChunks(webp);
    expect(webp.readUInt32LE(4)).toBe(webp.length - 8);
    expect(chunks.map((chunk) => chunk.type)).toEqual(['VP8X', 'ALPH', 'VP8 ']);
    expect(chunks[0]!.data[0]).toBe(0x10); // alpha alone: no profile, EXIF, XMP or animation
    expect(webpSize(webp)).toEqual({ width: 624, height: 624 });
    expect(webp.length).toBeLessThan(60_000);
  });

  it('would see a file that carries details', () => {
    const extended = Buffer.alloc(10);
    extended[0] = 0x18; // alpha and EXIF
    extended.writeUIntLE(623, 4, 3);
    extended.writeUIntLE(623, 7, 3);
    const webp = webpFile(
      riffChunk('VP8X', extended),
      riffChunk('ALPH', 'x'),
      riffChunk('VP8 ', 'frame'),
      riffChunk('EXIF', 'Artist\0someone'),
    );
    expect(webpChunks(webp).map((chunk) => chunk.type)).toEqual(['VP8X', 'ALPH', 'VP8 ', 'EXIF']);
    expect(webpChunks(webp)[0]!.data[0]).not.toBe(0x10);
    expect(webpSize(webp)).toEqual({ width: 624, height: 624 });
  });
});

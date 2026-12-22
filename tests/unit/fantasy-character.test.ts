import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pngChunks, pngHeader, pngPixels, pngRow, pngWith } from '../helpers/png';

// The character model gets the portrait's guard (site spec §7.5): the repo is public, so the committed cutout is small
// and carries no file details, never the original photo. Truecolor with alpha, since a palette made his skin grainy.
// The height gives a double-density desktop two pixels for each of the 272 the page shows him at.
const MAX_HEIGHT = 1004;
const MAX_BYTES = 800_000;

const cutout = () => readFileSync(new URL('../../src/assets/fantasy/character.png', import.meta.url));

/** A PNG's chunk types in order, consecutive ones of a type counted once: image data may span several IDATs. */
const chunkTypes = (png: Buffer) =>
  pngChunks(png)
    .map((chunk) => chunk.type)
    .filter((type, index, types) => type !== types[index - 1]);

/** How many of a PNG's pixels are clear, and how many of those still hold a color. */
function clearPixels(png: Buffer): { clear: number; colored: number } {
  const pixels = pngPixels(png);
  let clear = 0;
  let colored = 0;
  for (let at = 0; at < pixels.length; at += 4) {
    if (pixels[at + 3] !== 0) continue;
    clear++;
    if (pixels.readUIntBE(at, 3) !== 0) colored++;
  }
  return { clear, colored };
}

describe('the character model’s cutout', () => {
  it('carries no file details', () => {
    expect(chunkTypes(cutout())).toEqual(['IHDR', 'IDAT', 'IEND']);
  });

  it('ends at its end marker, with nothing hidden after it', () => {
    const png = cutout();
    expect(pngChunks(png).at(-1)!.end).toBe(png.length);
  });

  it('is a small truecolor cutout, taller than wide, never the full-size original', () => {
    const png = cutout();
    const { width, height, colorType } = pngHeader(png);
    expect(colorType).toBe(6);
    expect(height).toBeLessThanOrEqual(MAX_HEIGHT);
    expect(width).toBeLessThan(height);
    expect(png.length).toBeLessThan(MAX_BYTES);
  });

  it('keeps nothing of the background under its clear pixels', () => {
    const { clear, colored } = clearPixels(cutout());
    expect(clear).toBeGreaterThan(0);
    expect(colored).toBe(0);
  });

  it('would see a text chunk and a profile', () => {
    expect(chunkTypes(pngWith(['tEXt', 'iCCP']))).toEqual(['IHDR', 'tEXt', 'iCCP', 'IDAT', 'IEND']);
  });

  it('would see a color under a clear pixel', () => {
    const skin = [214, 168, 140, 255];
    expect(clearPixels(pngRow([...skin, 0, 0, 0, 0]))).toEqual({ clear: 1, colored: 0 });
    expect(clearPixels(pngRow([...skin, 62, 110, 40, 0]))).toEqual({ clear: 1, colored: 1 });
  });

  it('refuses a file whose pixels it would misread', () => {
    const pixels = [214, 168, 140, 255, 0, 0, 0, 0];
    expect(() => pngPixels(pngRow(pixels, { bitDepth: 16 }))).toThrow('bit depth 16');
    expect(() => pngPixels(pngRow(pixels, { interlace: 1 }))).toThrow('interlaced');
    expect(() => pngPixels(pngRow(pixels, { width: 3 }))).toThrow('9 bytes of image data, not 13');
  });
});

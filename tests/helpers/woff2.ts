import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

// What a test reads in a web font. A woff2 file (w3.org/TR/WOFF2) is a header of 48 bytes, a list of its tables, and the
// tables themselves in that order, in one Brotli stream. The tables read here are never rewritten for the stream, so each
// is as in any font file.

/** Their numbers in the format's list of known tables. */
const CMAP = 0;
const HEAD = 1;
const HHEA = 2;
const NAME = 5;
const OS2 = 6;
const GLYF = 10;
const LOCA = 11;
const PREP = 12;

function tablesOf(file: string): { has: (known: number) => boolean; read: (known: number) => Buffer } {
  const woff2 = readFileSync(file);
  if (woff2.toString('latin1', 0, 4) !== 'wOF2') throw new Error(`${file} is no woff2 file`);
  let at = 48;
  /** A length, seven bits to a byte; every byte but the last has its top bit set. */
  const length = () => {
    let value = 0;
    let byte: number;
    do {
      byte = woff2[at++]!;
      value = value * 128 + (byte & 127);
    } while (byte & 128);
    return value;
  };
  const list = Array.from({ length: woff2.readUInt16BE(12) }, () => {
    const flags = woff2[at++]!;
    const known = flags & 63;
    // A table that isn't on the format's list has its name written out.
    if (known === 63) at += 4;
    const original = length();
    // The two top bits say whether the stream holds the table rewritten, and then its length there follows.
    const rewritten = flags >> 6 !== (known === GLYF || known === LOCA ? 3 : 0);
    return { known, length: rewritten ? length() : original };
  });
  const stream = brotliDecompressSync(woff2.subarray(at, at + woff2.readUInt32BE(20)));
  const has = (known: number) => list.some((table) => table.known === known);
  const read = (known: number) => {
    const place = list.findIndex((table) => table.known === known);
    if (place < 0) throw new Error(`${file} lacks a table every font has (number ${known})`);
    const start = list.slice(0, place).reduce((sum, table) => sum + table.length, 0);
    return stream.subarray(start, start + list[place]!.length);
  };
  return { has, read };
}

/** Whether a font has a glyph for a code point, by its Windows Unicode map in format 4, the one every file here has. */
function glyphs(file: string): (point: number) => boolean {
  const cmap = tablesOf(file).read(CMAP);
  const maps = Array.from({ length: cmap.readUInt16BE(2) }, (_, at) => 4 + at * 8);
  const unicode = maps.find((at) => cmap.readUInt16BE(at) === 3 && cmap.readUInt16BE(at + 2) === 1);
  const map = unicode === undefined ? undefined : cmap.subarray(cmap.readUInt32BE(unicode + 4));
  if (map?.readUInt16BE(0) !== 4) throw new Error(`${file} has no character map in format 4`);
  // Four lists, one after the other, with an entry for each run of characters: its last one, its first one, what to add to
  // a character for its glyph, and where its glyphs are listed instead.
  const size = map.readUInt16BE(6);
  const [ends, starts, deltas, offsets] = [14, 16 + size, 16 + size * 2, 16 + size * 3] as const;
  return (point) => {
    for (let run = 0; run < size; run += 2) {
      if (point > map.readUInt16BE(ends + run)) continue;
      const start = map.readUInt16BE(starts + run);
      if (point < start) return false;
      const offset = map.readUInt16BE(offsets + run);
      const glyph = offset === 0 ? point : map.readUInt16BE(offsets + run + offset + (point - start) * 2);
      // Glyph 0 is the box drawn for a character the font hasn't got.
      return glyph !== 0 && (glyph + map.readUInt16BE(deltas + run)) % 65536 !== 0;
    }
    return false;
  };
}

/** The characters of `text` that the font has no glyph for, each once. */
export function missingFrom(file: string, text: string): string[] {
  const has = glyphs(file);
  return [...new Set(text)].filter((character) => !has(character.codePointAt(0)!));
}

/** The weight a font says it has, 100 to 900. */
export function weightOf(file: string): number {
  return tablesOf(file).read(OS2).readUInt16BE(4);
}

/** Whether a font has the program that prepares its hints. Linux may fit a font without one to the pixels by itself. */
export function hasHintProgram(file: string): boolean {
  return tablesOf(file).has(PREP);
}

/** What a font says of itself, by the number each piece has in the format: 0 its copyright notice, 14 its license's address. */
export function namesIn(file: string): Map<number, string> {
  const table = tablesOf(file).read(NAME);
  const texts = table.readUInt16BE(4);
  const names = new Map<number, string>();
  for (let at = 6; at < 6 + table.readUInt16BE(2) * 12; at += 12) {
    const [platform, , , id, length, offset] = Array.from({ length: 6 }, (_, field) => table.readUInt16BE(at + field * 2));
    // The Windows entries, two bytes a letter with the high one first.
    if (platform !== 3) continue;
    const text = Buffer.from(table.subarray(texts + offset!, texts + offset! + length!)).swap16();
    names.set(id!, text.toString('utf16le'));
  }
  return names;
}

/** The height of a font's line as each of its three tables gives it: which one counts depends on the system. */
export function lineMetrics(file: string) {
  const { read } = tablesOf(file);
  const [hhea, os2] = [read(HHEA), read(OS2)];
  const line = (from: Buffer, at: number) => ({
    ascent: from.readInt16BE(at),
    descent: from.readInt16BE(at + 2),
    lineGap: from.readInt16BE(at + 4),
  });
  return {
    unitsPerEm: read(HEAD).readUInt16BE(18),
    hhea: line(hhea, 4),
    typo: line(os2, 68),
    win: { ascent: os2.readUInt16BE(74), descent: -os2.readUInt16BE(76) },
  };
}

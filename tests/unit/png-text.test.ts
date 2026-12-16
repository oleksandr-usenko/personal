import { crc32, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { pngText, withPngText } from '../../scripts/png-text';

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** A valid 1×1 black PNG. */
function tinyPng(): Buffer {
  const header = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from([0, 0, 0, 0]))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** The chunks of a PNG, with whether each CRC is right. */
function chunks(png: Buffer): { type: string; crcOk: boolean }[] {
  const found = [];
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    const body = png.subarray(at + 4, at + 8 + length);
    found.push({ type: body.subarray(0, 4).toString('latin1'), crcOk: png.readUInt32BE(at + 8 + length) === crc32(body) });
    at += 12 + length;
  }
  return found;
}

describe('PNG text', () => {
  it('reads back the text it wrote, in UTF-8', () => {
    const text = 'Frontend Developer → Tech Lead, Valencia (CET)';
    expect(pngText(withPngText(tinyPng(), 'Description', text), 'Description')).toBe(text);
  });

  it('is undefined when the PNG holds no such text', () => {
    expect(pngText(tinyPng(), 'Description')).toBeUndefined();
    expect(pngText(withPngText(tinyPng(), 'Title', 'x'), 'Description')).toBeUndefined();
  });

  it('keeps the PNG valid: the text before IEND, every checksum right', () => {
    const png = withPngText(tinyPng(), 'Description', 'Oleksandr Usenko');
    expect(chunks(png).map((c) => c.type)).toEqual(['IHDR', 'IDAT', 'iTXt', 'IEND']);
    expect(chunks(png).every((c) => c.crcOk)).toBe(true);
  });

  it('replaces the text rather than adding a second copy', () => {
    const png = withPngText(withPngText(tinyPng(), 'Description', 'old'), 'Description', 'new');
    expect(chunks(png).filter((c) => c.type === 'iTXt')).toHaveLength(1);
    expect(pngText(png, 'Description')).toBe('new');
  });
});

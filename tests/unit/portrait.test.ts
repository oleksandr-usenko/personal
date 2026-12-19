import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The repo is public, so the committed portrait is a small crop with its file details stripped, never the original photo.
const bytes = readFileSync(new URL('../../src/assets/portrait.jpg', import.meta.url));

type Segment = { marker: number; payload: Buffer };

/** The segments of a JPEG from its start up to the image data (SOS), each with its marker and payload. */
function segmentsBeforeScan(jpeg: Buffer): Segment[] {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('not a JPEG');
  const segments: Segment[] = [];
  let at = 2;
  while (at + 2 <= jpeg.length) {
    if (jpeg[at] !== 0xff) throw new Error(`no JPEG marker at byte ${at}`);
    const marker = jpeg[at + 1]!;
    if (marker === 0xda) return segments;
    if (at + 4 > jpeg.length) break;
    const length = jpeg.readUInt16BE(at + 2);
    segments.push({ marker, payload: jpeg.subarray(at + 4, at + 2 + length) });
    at += 2 + length;
  }
  throw new Error('no image data');
}

/** Every segment that can carry file details: APP0 to APP15 (EXIF, XMP, ICC, IPTC, …) and comments, named by marker and leading text. */
function metadataSegments(jpeg: Buffer): string[] {
  return segmentsBeforeScan(jpeg)
    .filter(({ marker }) => (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe)
    .map(({ marker, payload }) => {
      const name = marker === 0xfe ? 'COM' : `APP${marker - 0xe0}`;
      const text = payload.subarray(0, 32).toString('latin1').split('\0')[0];
      return `${name} ${text}`;
    });
}

/** The width and height in the frame header (SOF0 to SOF15, except DHT, JPG and DAC). */
function jpegSize(jpeg: Buffer): { width: number; height: number } {
  const frame = segmentsBeforeScan(jpeg).find(
    ({ marker }) => marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker),
  );
  if (!frame) throw new Error('no frame header');
  return { height: frame.payload.readUInt16BE(1), width: frame.payload.readUInt16BE(3) };
}

/** A segment as bytes: marker, length, payload. */
function segment(marker: number, payload: string): Buffer {
  const body = Buffer.from(payload, 'latin1');
  const head = Buffer.alloc(4);
  head.writeUInt8(0xff, 0);
  head.writeUInt8(marker, 1);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([head, body]);
}

describe('the portrait photo', () => {
  it('carries no file details: its only metadata segment is the plain JFIF header', () => {
    expect(metadataSegments(bytes)).toEqual(['APP0 JFIF']);
  });

  it('ends at the end-of-image marker, with nothing hidden after it', () => {
    expect([...bytes.subarray(-2)]).toEqual([0xff, 0xd9]);
  });

  it('is a square crop of 340 to 1024 px (the ring asks for 340), never the full-size original', () => {
    const { width, height } = jpegSize(bytes);
    expect(width).toBe(height);
    expect(width).toBeGreaterThanOrEqual(340);
    expect(width).toBeLessThanOrEqual(1024);
    expect(bytes.length).toBeLessThan(300_000);
  });

  it('would see a comment, an IPTC byline and a color profile', () => {
    const tagged = Buffer.concat([
      Buffer.from([0xff, 0xd8]),
      segment(0xe0, 'JFIF\0'),
      segment(0xfe, 'Photo by someone'),
      segment(0xed, 'Photoshop 3.0\0byline'),
      segment(0xe2, 'ICC_PROFILE\0'),
      Buffer.from([0xff, 0xda]),
    ]);
    expect(metadataSegments(tagged)).toEqual(['APP0 JFIF', 'COM Photo by someone', 'APP13 Photoshop 3.0', 'APP2 ICC_PROFILE']);
  });
});

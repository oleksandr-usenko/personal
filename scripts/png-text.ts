/**
 * Text kept inside a PNG, in an iTXt chunk (UTF-8). `render-assets.ts` writes the social image's text into it, so a
 * test can tell a stale image from the current data without comparing pixels, which differ between machines.
 */
import { crc32, inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

interface Chunk {
  type: string;
  data: Buffer;
}

function readChunks(png: Uint8Array): Chunk[] {
  const buffer = Buffer.from(png);
  if (!buffer.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG');
  const chunks: Chunk[] = [];
  for (let at = 8; at < buffer.length; ) {
    const length = buffer.readUInt32BE(at);
    chunks.push({
      type: buffer.subarray(at + 4, at + 8).toString('latin1'),
      data: buffer.subarray(at + 8, at + 8 + length),
    });
    at += 12 + length;
  }
  return chunks;
}

function writeChunk({ type, data }: Chunk): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** An iTXt chunk's keyword and text: keyword, NUL, compression flag and method, language, NUL, translated keyword, NUL, text. */
function parseItxt(data: Buffer): { keyword: string; text: string } {
  const keywordEnd = data.indexOf(0);
  const compressed = data[keywordEnd + 1] === 1;
  const languageEnd = data.indexOf(0, keywordEnd + 3);
  const translatedEnd = data.indexOf(0, languageEnd + 1);
  const raw = data.subarray(translatedEnd + 1);
  return {
    keyword: data.subarray(0, keywordEnd).toString('latin1'),
    text: (compressed ? inflateSync(raw) : raw).toString('utf8'),
  };
}

/** The PNG with `text` stored under `keyword`, replacing any text already there, just before IEND. */
export function withPngText(png: Uint8Array, keyword: string, text: string): Buffer {
  const kept = readChunks(png).filter((chunk) => chunk.type !== 'iTXt' || parseItxt(chunk.data).keyword !== keyword);
  const itxt: Chunk = {
    type: 'iTXt',
    data: Buffer.concat([Buffer.from(keyword, 'latin1'), Buffer.from([0, 0, 0, 0, 0]), Buffer.from(text, 'utf8')]),
  };
  const end = kept.findIndex((chunk) => chunk.type === 'IEND');
  return Buffer.concat([SIGNATURE, ...[...kept.slice(0, end), itxt, ...kept.slice(end)].map(writeChunk)]);
}

/** The text stored under `keyword`, or undefined when there is none. */
export function pngText(png: Uint8Array, keyword: string): string | undefined {
  for (const chunk of readChunks(png)) {
    if (chunk.type !== 'iTXt') continue;
    const entry = parseItxt(chunk.data);
    if (entry.keyword === keyword) return entry.text;
  }
  return undefined;
}

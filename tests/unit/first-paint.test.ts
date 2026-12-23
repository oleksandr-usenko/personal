import { brotliCompressSync, constants } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { documentBytes } from '../../scripts/first-paint';

describe('documentBytes', () => {
  it("is Brotli's size at quality 4, as LHCI's server compresses", () => {
    const html = Array.from({ length: 400 }, (_, n) => `<li class="role-${n % 7}">Ünïcode ${n * n}</li>`).join('\n');
    const at = (quality: number) =>
      brotliCompressSync(html, { params: { [constants.BROTLI_PARAM_QUALITY]: quality } }).length;

    expect(documentBytes(html)).toBe(at(4));
    // The fixture tells the qualities apart; zlib's own default is 11.
    expect(at(4)).not.toBe(at(3));
    expect(at(4)).not.toBe(at(5));
    expect(at(4)).not.toBe(at(11));
  });
});

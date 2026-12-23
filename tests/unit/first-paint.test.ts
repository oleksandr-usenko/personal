import { brotliCompressSync, constants } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { documentBytes, fontPreloadsOf } from '../../scripts/first-paint';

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

describe('fontPreloadsOf', () => {
  it('finds the fonts a page preloads, and no other link', () => {
    const html = [
      '<link rel="stylesheet" href="/_astro/a.css">',
      '<link rel="preload" href="/_astro/fonts/a.woff2" as="font" type="font/woff2" crossorigin>',
      '<link rel="preload" href="/_astro/hero.webp" as="image">',
      '<link rel="prefetch" href="/_astro/fonts/later.woff2" as="font">',
      '<link as="font" crossorigin rel="preload" href="/_astro/fonts/b.woff2">',
    ].join('');

    expect(fontPreloadsOf(html)).toEqual(['/_astro/fonts/a.woff2', '/_astro/fonts/b.woff2']);
  });
});

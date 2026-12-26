/**
 * What a first paint waits for, for `check-build.ts`: the documents of every home page, `/fantasy` and `/fantasy/mounts`,
 * and the fonts a home page preloads, by size. ADR 3 has the measurements both limits come from.
 */
import { brotliCompressSync, constants } from 'node:zlib';

/**
 * The most the compressed HTML of each page may weigh. Lighthouse's model delivers 14 600 bytes in a first response,
 * headers included, and charges one more round trip, 150 ms, for anything past that; LHCI's server adds about 400 of
 * headers.
 */
export const DOCUMENT_LIMIT_BYTES = 14_200;

/**
 * The most a font that a home page preloads may weigh. The display font is the last to arrive of the six files the page
 * asks for right after its HTML. Up to 21 900 bytes, 305 of them LHCI's headers, it needs no round trip more than the
 * budget has room for in ADR 3's forced case.
 */
export const FONT_LIMIT_BYTES = 21_595;

/** A page's HTML as LHCI's server sends it: Brotli at quality 4, without the headers. */
export function documentBytes(html: string): number {
  return brotliCompressSync(html, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }).length;
}

/** The addresses of the fonts a built page preloads. */
export function fontPreloadsOf(html: string): string[] {
  return [...html.matchAll(/<link\b[^>]*>/gi)].flatMap(([tag]) => {
    if (!/\brel\s*=\s*["']?preload\b/i.test(tag) || !/\bas\s*=\s*["']?font\b/i.test(tag)) return [];
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    return href ? [href] : [];
  });
}

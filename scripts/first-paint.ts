/**
 * What the home page's first paint waits for, for `check-build.ts`: `/`'s document, by size. ADR 3 has the
 * measurements its limit comes from.
 */
import { brotliCompressSync, constants } from 'node:zlib';

/**
 * The most `/`'s compressed HTML may weigh. Lighthouse's model delivers 14 600 bytes in a first response, headers
 * included, and charges one more round trip, 150 ms, for anything past that; LHCI's server adds about 400 of headers.
 */
export const DOCUMENT_LIMIT_BYTES = 14_200;

/** A page's HTML as LHCI's server sends it: Brotli at quality 4, without the headers. */
export function documentBytes(html: string): number {
  return brotliCompressSync(html, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }).length;
}

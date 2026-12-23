import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import astroConfig from '../../astro.config';
import { FONT_LIMIT_BYTES } from '../../scripts/first-paint';
import { LATIN } from '../helpers/latin';

// The font of the name and the headings, Cormorant Garamond 600, is a trimmed copy in the repository, so that `/` stays
// inside its LCP budget when Lighthouse takes its larger graph (ADR 3). astro.config.ts says what the copy lacks and how
// it is made.

const FONT = 'src/assets/fonts/cormorant-garamond-latin-600.woff2';
const inRepo = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

/** A code point as CSS writes it: "0131", "FEFF". */
const hex = (point: number) => point.toString(16).toUpperCase().padStart(4, '0');

describe('the display font', () => {
  it('is the file in the repository, with the latin range', () => {
    const family = astroConfig.fonts?.find(({ cssVariable }) => cssVariable === '--font-display');
    expect(family?.provider.name).toBe('local');
    const unicodeRange = LATIN.map(([from, to]) => `U+${hex(from)}${to === from ? '' : `-${hex(to)}`}`);
    expect(family).toMatchObject({
      options: { variants: [{ src: [`./${FONT}`], weight: 600, style: 'normal', unicodeRange }] },
    });
  });

  it("stays under the line the home page's LCP needs", () => {
    expect(statSync(inRepo(FONT)).size).toBeLessThanOrEqual(FONT_LIMIT_BYTES);
  });

  it('comes with its license and its copyright notice', () => {
    const license = readFileSync(inRepo('src/assets/fonts/OFL.txt'), 'utf8');
    expect(license).toContain('Copyright 2015 the Cormorant Project Authors (github.com/CatharsisFonts/Cormorant)');
    expect(license).toContain('SIL OPEN FONT LICENSE Version 1.1');
  });
});

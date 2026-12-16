import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { comparableText } from '../../scripts/pdf-text';
import { pngText } from '../../scripts/png-text';
import { cv } from '../../src/data/cv';
import { availabilityLine } from '../../src/lib/format';
import { SITE_URL } from '../../src/lib/site';

// The committed social image, as link previews show it. `pnpm assets` writes the card's text into the PNG, so a
// change to the headline or the availability without a fresh image fails here.
const png = readFileSync(new URL('../../public/og/home.png', import.meta.url));

describe('the social image', () => {
  it('shows the current name, headline and availability', () => {
    const text = pngText(png, 'Description');
    expect(text, 'public/og/home.png carries no text: run pnpm build && pnpm assets').toBeDefined();
    const expected = [cv.identity.name, cv.identity.headline, availabilityLine(cv), new URL(SITE_URL).host].join(' ');
    expect(comparableText(text!)).toBe(comparableText(expected));
  });
});

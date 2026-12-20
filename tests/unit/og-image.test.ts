import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { comparableText } from '../../scripts/pdf-text';
import { pngText } from '../../scripts/png-text';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import { availabilityLine } from '../../src/lib/format';
import { classLine, guildTag } from '../../src/lib/fantasy/sheet';
import { SITE_URL } from '../../src/lib/site';

// The committed social images, as link previews show them. `pnpm assets` writes each card's text into its PNG, so a
// change to what a card says without a fresh image fails here.
function cardText(file: string): string | undefined {
  const url = new URL(`../../public/${file}`, import.meta.url);
  return existsSync(url) ? pngText(readFileSync(url), 'Description') : undefined;
}

const host = new URL(SITE_URL).host;

describe('the social image', () => {
  it('shows the current name, headline and availability', () => {
    const text = cardText('og/home.png');
    expect(text, 'public/og/home.png carries no text: run pnpm build && pnpm assets').toBeDefined();
    const expected = [cv.identity.name, cv.identity.headline, availabilityLine(cv), host].join(' ');
    expect(comparableText(text!)).toBe(comparableText(expected));
  });

  it("shows the character sheet's current name, tag and class", () => {
    const text = cardText('og/fantasy.png');
    expect(text, 'public/og/fantasy.png carries no text: run pnpm build && pnpm assets').toBeDefined();
    const expected = [cv.identity.name, guildTag(cv, fantasy), classLine(cv, fantasy), host].join(' ');
    expect(comparableText(text!)).toBe(comparableText(expected));
  });
});

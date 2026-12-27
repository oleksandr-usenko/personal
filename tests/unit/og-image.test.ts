import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { comparableText } from '../../scripts/pdf-text';
import { pngText } from '../../scripts/png-text';
import { cv } from '../../src/data/cv';
import { homeCvFor } from '../../src/data/cv-text';
import { fantasy } from '../../src/data/fantasy';
import { availabilityLine } from '../../src/lib/format';
import { guildTag } from '../../src/lib/fantasy/sheet';
import { LOCALE_INFO, LOCALES } from '../../src/lib/locales';
import { SITE_URL } from '../../src/lib/site';

// The committed social images, as link previews show them. `pnpm assets` writes each card's text into its PNG, so a
// change to what a card says without a fresh image fails here.
const image = (file: string) => new URL(`../../public/${file}`, import.meta.url);

function cardText(file: string): string | undefined {
  return existsSync(image(file)) ? pngText(readFileSync(image(file)), 'Description') : undefined;
}

const host = new URL(SITE_URL).host;

/** Some link previews leave out a large image. Renders differ between machines, so the committed one stays well under. */
const MAX_IMAGE_BYTES = 300_000;

describe('the social image', () => {
  it.each(LOCALES)('shows the current name, headline and availability in "%s"', (locale) => {
    const file = LOCALE_INFO[locale].ogImage.slice(1);
    const text = cardText(file);
    expect(text, `public/${file} carries no text: run pnpm build && pnpm assets`).toBeDefined();
    const { identity } = homeCvFor(locale);
    const expected = [identity.name, identity.headline, availabilityLine(homeCvFor(locale), locale), host].join(' ');
    expect(comparableText(text!)).toBe(comparableText(expected));
  });

  it("shows the character sheet's current name, tag and class", () => {
    const text = cardText('og/fantasy.png');
    expect(text, 'public/og/fantasy.png carries no text: run pnpm build && pnpm assets').toBeDefined();
    const expected = [cv.identity.name, guildTag(cv, fantasy), fantasy.header.classLine, host].join(' ');
    expect(comparableText(text!)).toBe(comparableText(expected));
  });

  it("keeps the character sheet's image under 300 000 bytes", () => {
    expect(statSync(image('og/fantasy.png')).size).toBeLessThan(MAX_IMAGE_BYTES);
  });
});

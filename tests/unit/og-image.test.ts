import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { comparableText } from '../../scripts/pdf-text';
import { pngText } from '../../scripts/png-text';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import { availabilityLine } from '../../src/lib/format';
import { iconCreditLine } from '../../src/lib/fantasy/icons';
import { classLine, guildTag } from '../../src/lib/fantasy/sheet';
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
  it('shows the current name, headline and availability', () => {
    const text = cardText('og/home.png');
    expect(text, 'public/og/home.png carries no text: run pnpm build && pnpm assets').toBeDefined();
    const expected = [cv.identity.name, cv.identity.headline, availabilityLine(cv), host].join(' ');
    expect(comparableText(text!)).toBe(comparableText(expected));
  });

  it("shows the character sheet's current name, tag and class, and credits its icons", () => {
    const text = cardText('og/fantasy.png');
    expect(text, 'public/og/fantasy.png carries no text: run pnpm build && pnpm assets').toBeDefined();
    const credit = iconCreditLine(fantasy.gear.map((item) => item.icon));
    const expected = [cv.identity.name, guildTag(cv, fantasy), classLine(cv, fantasy), host, credit].join(' ');
    expect(comparableText(text!)).toBe(comparableText(expected));
  });

  it("keeps the character sheet's image under 300 000 bytes", () => {
    expect(statSync(image('og/fantasy.png')).size).toBeLessThan(MAX_IMAGE_BYTES);
  });
});

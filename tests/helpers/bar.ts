import { expect, type Locator, type Page } from '@playwright/test';
import { englishCvNote, wordsFor } from '../../src/data/words';
import { LOCALE_INFO, type Locale } from '../../src/lib/locales';
import { type Box, inside } from './boxes';

/** The bar at the top of the home page or of a fantasy page: the frame around its links and the switch. */
export const barOf = (page: Page) => page.locator('.site-header, .fantasy-bar');

/**
 * The narrowest window, in px, of each stage of the home page's bar (translations spec §3): everything on one line; all
 * the language codes beside the CV link, with the usual gaps; all of them there, closer together; only the other
 * languages' codes there. In a narrower one the codes have a line of their own. They are the widths of site-switch.css's
 * media queries.
 */
export const BAR_FROM = { oneLine: 816, roomyGaps: 410, allCodes: 384, otherCodes: 360 } as const;

/**
 * What a language's code is called on a page in `locale`: "ES, Spanish". The browser adds a space before the hidden part,
 * which is laid out apart from the line.
 */
export const codeName = (locale: Locale, code: Locale) =>
  new RegExp(`^${LOCALE_INFO[code].code} ?, ${wordsFor(locale).languageNames[code]}$`);

/**
 * What the bar's and the footer's link to the CV is called on a page in `locale`: "CV", and after it, unseen, that the CV
 * is in English where the language borrows it.
 */
export const cvName = (locale: Locale) =>
  new RegExp(`^${wordsFor(locale).header.cv} ?${englishCvNote(locale) ?? ''}$`);

/** The box of the words seen in each of `links`: a range over them, since a link's own box is taller and wider. */
export async function wordsOf(links: Locator): Promise<{ text: string; box: Box }[]> {
  return links.evaluateAll((all) =>
    all.map((link) => {
      const words = document.createRange();
      words.selectNodeContents(link);
      const hidden = link.querySelector('.visually-hidden');
      if (hidden) words.setEndBefore(hidden);
      const { x, y, width, height } = words.getBoundingClientRect();
      return { text: words.toString().trim(), box: { x, y, width, height } };
    }),
  );
}

/** The middle of a box, from top to bottom. */
export const middle = ({ y, height }: Box) => y + height / 2;

/**
 * Tabs through the bar's links, from the skip link before it, which `skipLink` names: each shows its focus outline, and
 * the whole of it lies inside the bar's frame.
 */
export async function expectOutlinesInside(page: Page, skipLink = 'Skip to content'): Promise<void> {
  const bar = barOf(page);
  await expect(bar, 'nothing cuts what reaches past the frame').toHaveCSS('overflow', 'visible');
  const links = await bar.getByRole('link').all();
  expect(links.length).toBeGreaterThan(0);
  await page.getByRole('link', { name: skipLink }).focus();
  for (const link of links) {
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    const name = await link.textContent();
    const { style, reach } = await link.evaluate((el) => {
      const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(el);
      return { style: outlineStyle, reach: parseFloat(outlineWidth) + parseFloat(outlineOffset) };
    });
    expect(style, `${name}: its focus outline`).not.toBe('none');
    const { x, y, width, height } = (await link.boundingBox())!;
    const outline = { x: x - reach, y: y - reach, width: width + 2 * reach, height: height + 2 * reach };
    expect(inside(outline, (await bar.boundingBox())!), `${name}: its focus outline inside the frame`).toBe(true);
  }
}

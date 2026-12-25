import { expect, type Locator, type Page } from '@playwright/test';
import { type Box, inside } from './boxes';

/** The bar at the top of the home page or of a fantasy page: the frame around its links and the switch. */
export const barOf = (page: Page) => page.locator('.site-header, .fantasy-bar');

/** The box of the words in each of `links`: a range over them, since a link's own box is taller and wider. */
export async function wordsOf(links: Locator): Promise<{ text: string; box: Box }[]> {
  return links.evaluateAll((all) =>
    all.map((link) => {
      const words = document.createRange();
      words.selectNodeContents(link);
      const { x, y, width, height } = words.getBoundingClientRect();
      return { text: link.textContent!.trim(), box: { x, y, width, height } };
    }),
  );
}

/** The middle of a box, from top to bottom. */
export const middle = ({ y, height }: Box) => y + height / 2;

/** Tabs through the bar's links: each shows its focus outline, and the whole of it lies inside the bar's frame. */
export async function expectOutlinesInside(page: Page): Promise<void> {
  const bar = barOf(page);
  await expect(bar, 'nothing cuts what reaches past the frame').toHaveCSS('overflow', 'visible');
  const links = await bar.getByRole('link').all();
  expect(links.length).toBeGreaterThan(0);
  // The skip link comes before the bar.
  await page.getByRole('link', { name: 'Skip to content' }).focus();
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

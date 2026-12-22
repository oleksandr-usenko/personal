import { expect, type Locator } from '@playwright/test';

/** From the narrowest phone to a desktop, and the first width past 48 rem (768 px), where a second column may start. */
export const SWEEP = [...Array.from({ length: 141 }, (_, step) => 320 + step * 8), 769];

/**
 * The email address beside a contact form, at each width: on one line, on a page no wider than the window. Beside it
 * the form stays comfortable, no field under 20 rem and no topic broken inside its label. `section` holds the form, on
 * a page already open: it is resized, not loaded again, so a sweep stays quick.
 */
export async function expectEmailBesideForm(section: Locator, widths: number[]): Promise<void> {
  const page = section.page();
  // Until its script runs the address is longer ("user [at] domain"), and a fallback font has other widths.
  const email = section.getByRole('complementary', { name: 'Email' }).getByRole('link');
  await expect(email).toHaveAttribute('href', /^mailto:/);
  await page.evaluate(() => document.fonts.ready);

  const problems: string[] = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    const found = await section.evaluate((el) => {
      /** How many lines an element's own text, its last node, takes. */
      const lines = (of: Element) => {
        const text = document.createRange();
        text.selectNodeContents(of.lastChild!);
        return new Set([...text.getClientRects()].map((rect) => rect.top)).size;
      };
      const form = el.querySelector('form')!;
      const aside = el.querySelector('aside')!;
      return {
        page: document.documentElement.scrollWidth,
        emailLines: lines(aside.querySelector('a')!),
        beside: aside.getBoundingClientRect().top < form.getBoundingClientRect().bottom,
        field: Math.min(...['name', 'email', 'message'].map((name) => form.querySelector(`[name="${name}"]`)!.clientWidth)),
        topicLines: Math.max(...[...form.querySelectorAll('label:has([type="radio"])')].map(lines)),
      };
    });
    if (found.page > width) problems.push(`${width}px: the page is ${found.page}px wide`);
    if (found.emailLines !== 1) problems.push(`${width}px: the address takes ${found.emailLines} lines`);
    if (found.beside && found.field < 320) problems.push(`${width}px: a field is ${found.field}px wide`);
    if (found.topicLines !== 1) problems.push(`${width}px: a topic takes ${found.topicLines} lines`);
  }
  expect(problems).toEqual([]);
}

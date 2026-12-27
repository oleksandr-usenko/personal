import { expect, test, type Page } from '@playwright/test';
import { cv } from '../../src/data/cv';
import { wordsFor } from '../../src/data/words';
import { LOCALE_INFO, LOCALES } from '../../src/lib/locales';
import { pageErrors } from '../helpers/arrival';
import { HOLD_MS, openBeforeCovers, openHeld } from '../helpers/late';

// A home page's larger scripts, the contact form's and the covers' with the haze's warm-up, load after its first paint
// (ADR 3, translations spec §7). Until they arrive, or when they never do, the form is a plain post and a tile a plain
// link. The tests show that the page asks for them only after that paint, what the form and a tile do without them, and
// that one that fails doesn't stop the next. They can't show how the build ships them: the dev server gives every script an
// address of its own. That a built home page holds exactly two late scripts, both files, only `pnpm check:build` sees.

/** The home page's late scripts the browser has loaded, by file name, and when it asked for each. */
const lateScriptsOf = (page: Page) =>
  page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map(({ name, startTime }) => ({ file: new URL(name).pathname.split('/').at(-1)!, startTime }))
      .filter(({ file }) => ['contact-form.ts', 'covers.ts', 'haze-warm-up.ts'].includes(file))
      .sort((a, b) => a.file.localeCompare(b.file)),
  );

for (const locale of LOCALES) {
  const { home, contactSent } = LOCALE_INFO[locale];

  test.describe(`the late scripts on ${home}`, () => {
    test('asks for the form, cover and warm-up scripts only after the first paint', async ({ page }) => {
      await openHeld(page, home);
      const paintedAt = () =>
        page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null);
      await expect.poll(paintedAt).not.toBeNull();
      await expect
        .poll(async () => (await lateScriptsOf(page)).map(({ file }) => file))
        .toEqual(['contact-form.ts', 'covers.ts', 'haze-warm-up.ts']);
      const paint = await paintedAt();
      expect(paint!, 'the first paint was held back').toBeGreaterThanOrEqual(HOLD_MS);
      for (const { file, startTime } of await lateScriptsOf(page)) {
        expect(startTime, file).toBeGreaterThanOrEqual(paint!);
      }
    });

    test('the form posts plainly when its script never arrives', async ({ page }) => {
      const { contact } = wordsFor(locale);
      const errors = pageErrors(page);
      const aborted: string[] = [];
      await page.route(/contact-form|ContactScript/, (route) => {
        aborted.push(route.request().url());
        return route.abort();
      });
      await page.goto(home);
      await expect.poll(() => aborted.length, 'the script was asked for').toBeGreaterThan(0);
      // A script that fails leaves the next one to run.
      await expect(page.locator('#portfolio')).toHaveAttribute('data-enhanced');
      await expect(page.locator('#contact form')).not.toHaveAttribute('data-enhanced');

      const form = page.locator('#contact form');
      await form.getByLabel(contact.fields.name, { exact: true }).fill('Ada Lovelace');
      await form.getByLabel(contact.fields.email, { exact: true }).fill('ada@example.test');
      await form.getByLabel(contact.fields.message, { exact: true }).fill('We have a senior frontend role for you.');
      await form.getByRole('button', { name: contact.submit, exact: true }).click();

      await expect(page).toHaveURL(contactSent);
      await expect(page.locator('h1')).toHaveText(contact.sentTitle);
      expect(errors).toEqual([]);
    });

    test('a tile is a plain link before the covers script', async ({ page, context }) => {
      const { host, href } = new URL(cv.projects[0]!.url);
      // The product's own site is never asked for.
      await context.route(
        (url) => url.host === host,
        (route) => route.fulfill({ contentType: 'text/html', body: '<title>The product</title>' }),
      );
      const errors = pageErrors(page);
      const letCome = await openBeforeCovers(page, home);

      const popup = page.waitForEvent('popup');
      // The tile's link lies over its cover, so Playwright must not wait for the cover itself.
      await page.locator('#portfolio .tile-cover').first().click({ force: true });
      await expect(await popup).toHaveURL(href);
      await expect(page.locator('#portfolio')).not.toHaveAttribute('data-enhanced');
      expect(errors).toEqual([]);

      await letCome();
      expect(errors).toEqual([]);
    });
  });
}

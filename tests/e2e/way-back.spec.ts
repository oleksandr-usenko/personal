import { expect, type Page, test } from '@playwright/test';
import { FANTASY_TABS } from '../../src/lib/fantasy/tabs';
import { arrival, pageErrors, revealed, settled } from '../helpers/arrival';

// The way back from the character sheet to the home page a visitor came from, in their language (translations spec §4).
// The home page notes its address in the tab's storage, and the sheet reads it there: "Formal" leads to that page, and
// the footer's CV link to that language's CV. Without a note that holds, both lead to the English pages.

const modeSwitch = (page: Page) => page.locator('.mode-switch');
const formal = (page: Page) => modeSwitch(page).getByRole('link', { name: 'Formal', exact: true });
const fantasy = (page: Page) => modeSwitch(page).getByRole('link', { name: 'Fantasy', exact: true });
const cvLink = (page: Page) => page.getByRole('contentinfo').getByRole('link', { name: 'CV', exact: true });

const ENGLISH = { home: '/', cv: '/cv' };
const SPANISH = { home: '/es', cv: '/es/cv' };

/** Where the open sheet's two ways back lead. */
async function expectWayBack(page: Page, { home, cv }: typeof ENGLISH, when: string): Promise<void> {
  await expect(formal(page), `"Formal", ${when}`).toHaveAttribute('href', home);
  await expect(cvLink(page), `the CV link, ${when}`).toHaveAttribute('href', cv);
}

/** Opens the sheet in a tab whose storage holds `noted`, from a page that writes nothing there. */
async function openSheetWith(page: Page, noted: string): Promise<void> {
  await page.goto('/cv');
  await page.evaluate((value) => sessionStorage.setItem('home', value), noted);
  await page.goto('/fantasy');
}

test('leads back to the Spanish pages, from every page of the sheet', async ({ page }) => {
  await page.goto('/es');
  await revealed(page);
  await fantasy(page).click();
  await expect(page).toHaveURL('/fantasy');
  await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-fantasy');

  for (const { path, label } of FANTASY_TABS) {
    await page.getByRole('navigation', { name: 'Character sheet' }).getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expectWayBack(page, SPANISH, `on ${path}`);
  }
  for (const path of ['/fantasy/error?reason=invalid', '/fantasy/sent']) {
    await page.goto(path);
    await expectWayBack(page, SPANISH, `on ${path}`);
  }

  await revealed(page);
  await formal(page).click();
  await expect(page).toHaveURL('/es');
  await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-formal');
});

test('leads back to the English pages, and follows the last home page', async ({ page }) => {
  await page.goto('/');
  await fantasy(page).click();
  await expect(page).toHaveURL('/fantasy');
  await expectWayBack(page, ENGLISH, 'from /');

  await page.goto('/es');
  await page.goto('/fantasy');
  await expectWayBack(page, SPANISH, 'after /es');
  await page.goto('/es');
  await page.goto('/');
  await page.goto('/fantasy');
  await expectWayBack(page, ENGLISH, 'after /es and then /');
});

test('follows a home page that Back brought up from the browser cache', async ({ page }) => {
  // No script of such a page runs again; the browser only says that it is shown. Playwright turns that cache off, so the
  // test says it instead, on a page whose tab has seen the English home page since.
  await page.goto('/es');
  await page.evaluate(() => {
    sessionStorage.setItem('home', '/');
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await fantasy(page).click();
  await expect(page).toHaveURL('/fantasy');
  await expectWayBack(page, SPANISH, 'after Back to /es');
});

test("follows nothing that isn't on the list of home pages", async ({ page }) => {
  const errors = pageErrors(page);
  await openSheetWith(page, '/es');
  await expectWayBack(page, SPANISH, 'with a home page noted');
  for (const noted of ['/es/cv', '//example.com', 'https://example.com/es', 'javascript:alert(1)', 'toString', '']) {
    await openSheetWith(page, noted);
    await expectWayBack(page, ENGLISH, `with ${JSON.stringify(noted)} noted`);
  }
  await settled(page);
  expect(errors).toEqual([]);
});

test('leads to the English pages where the storage is blocked', async ({ page }) => {
  const errors = pageErrors(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new DOMException('Access is denied for this document.', 'SecurityError');
      },
    });
  });
  await page.goto('/es');
  await settled(page);
  await fantasy(page).click();
  await expect(page).toHaveURL('/fantasy');
  await expectWayBack(page, ENGLISH, 'with the storage blocked');
  await settled(page);
  expect(errors).toEqual([]);
});

test('stores nothing beyond the tab', async ({ page, context }) => {
  await page.goto('/es');
  await page.goto('/fantasy');
  await expectWayBack(page, SPANISH, 'in the first tab');

  const second = await context.newPage();
  await second.goto('/fantasy');
  await expectWayBack(second, ENGLISH, 'in a second tab');

  const stored = await page.evaluate(() => ({
    tab: { ...sessionStorage },
    beyond: localStorage.length,
    cookie: document.cookie,
  }));
  expect(stored).toEqual({ tab: { home: '/es' }, beyond: 0, cookie: '' });
  expect(await context.cookies()).toEqual([]);
});

test('leaves the CV pages to lead back to their own language', async ({ page }) => {
  const htmlOf = async (path: string) => (await page.request.get(path)).text();
  expect(await htmlOf('/es'), 'what a page with the note holds').toContain('sessionStorage');
  // The English one looks for a visitor from the Ukrainian pages (`ukrainian.spec.ts`). The Spanish one has no such.
  expect(await htmlOf('/cv')).toContain('sessionStorage');
  expect(await htmlOf('/es/cv')).not.toContain('sessionStorage');

  // Each CV leads back to its own language: who changes from the Spanish CV to the English one goes on in English.
  const back = page.locator('.cv-back');
  await page.goto('/es');
  await page.goto('/cv');
  await expect(back).toHaveAttribute('href', '/');
  await page.goto('/');
  await page.goto('/es/cv');
  await expect(back).toHaveAttribute('href', '/es');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('leads to the English pages', async ({ page }) => {
    await page.goto('/es');
    await fantasy(page).click();
    await expect(page).toHaveURL('/fantasy');
    await expectWayBack(page, ENGLISH, 'without JavaScript');
  });
});

import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { wordsFor } from '../../src/data/words';
import { LOCALE_INFO, LOCALES, type Locale } from '../../src/lib/locales';
import { arrival, pageErrors, revealed, settled } from '../helpers/arrival';
import { BAR_FROM, barOf, codeName, middle } from '../helpers/bar';
import { type Box, overlaps } from '../helpers/boxes';
import { resize, setTextSize } from '../helpers/window';

// The language codes in the bar of the home pages and of the CV pages (translations spec §3).

const PAGES = LOCALES.flatMap((locale) =>
  (['home', 'cv'] as const).map((page) => ({ locale, page, path: LOCALE_INFO[locale][page] })),
);

const languages = (page: Page, locale: Locale) =>
  page.getByRole('navigation', { name: wordsFor(locale).header.languageLabel, exact: true });
/** The code of the page's own language, and the other one's. */
const current = (page: Page) => page.locator('.lang-switch a[aria-current]');
const other = (page: Page) => page.locator('.lang-switch a:not([aria-current])');

/** Opens a page and waits for its fonts: a late one would move what is measured. */
async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

const boxOf = async (part: Locator): Promise<Box> => (await part.boundingBox())!;
const boxesOf = async (parts: Locator): Promise<Box[]> => Promise.all((await parts.all()).map(boxOf));
const onOneLine = (boxes: Box[]) => boxes.every((box) => Math.abs(middle(box) - middle(boxes[0]!)) <= 0.5);

/** The bar's links as they show now: a code that steps aside isn't among them. */
const shownLinks = (page: Page) => barOf(page).locator('a:visible');

/** No two of the bar's links overlap, and each code is a target of at least 24 by 24 px (WCAG 2.5.8). */
async function expectRoom(page: Page, where: string): Promise<void> {
  const links = await shownLinks(page).all();
  const boxes = await Promise.all(links.map(async (link) => ({ name: await link.innerText(), box: await boxOf(link) })));
  for (const [at, one] of boxes.entries()) {
    for (const two of boxes.slice(at + 1)) {
      expect(overlaps(one.box, two.box), `"${one.name}" over "${two.name}", ${where}`).toBe(false);
    }
  }
  for (const { width, height } of await boxesOf(page.locator('.lang-switch a:visible'))) {
    expect(Math.min(width, height), `a code's shorter side, ${where}`).toBeGreaterThanOrEqual(24);
  }
}

/** Where the codes stand in a window too narrow for the bar's one line, read from the page. */
async function stageOf(page: Page): Promise<string> {
  const codes = await boxesOf(page.locator('.lang-switch a:visible'));
  const cv = await boxOf(page.locator('.site-cv-link'));
  const sections = await boxesOf(page.locator('.site-nav a'));
  const under = (lower: Box[], upper: Box[]) =>
    Math.min(...lower.map(({ y }) => y)) >= Math.max(...upper.map(({ y, height }) => y + height));
  const place = onOneLine([...codes, cv])
    ? 'beside the CV link'
    : onOneLine(codes) && under(codes, [cv]) && under(sections, codes)
      ? 'on a line of their own'
      : 'elsewhere';
  return `${codes.length} ${place}`;
}

const STAGE = {
  all: '2 beside the CV link',
  'other only': '1 beside the CV link',
  'own line': '2 on a line of their own',
};

/** The narrowest window, in px, whose section links take one line in every language: site-switch.css's 22rem. */
const SECTIONS_FIT_FROM = 352;

/** The stage in windows as wide as phones are, and on both sides of each width a stage starts at, in every language. */
const STAGES: Record<number, keyof typeof STAGE> = {
  ...{ 320: 'own line', 356: 'other only', 360: 'other only', 375: 'all', 390: 'all', 412: 'all' },
  [SECTIONS_FIT_FROM]: 'other only',
  [BAR_FROM.otherCode - 1]: 'own line',
  [BAR_FROM.otherCode]: 'other only',
  [BAR_FROM.bothCodes - 1]: 'other only',
  [BAR_FROM.bothCodes]: 'all',
};
const PHONES = Object.keys(STAGES).map(Number);

/** The boxes of the bar's links: the sections', the codes' and the CV link's. */
async function barLinks(page: Page): Promise<{ sections: Box[]; codes: Box[]; cv: Box }> {
  return {
    sections: await boxesOf(page.locator('.site-nav a')),
    codes: await boxesOf(page.locator('.lang-switch a')),
    cv: await boxOf(page.locator('.site-cv-link')),
  };
}

/** Everything in the bar stands on one line, and two neighbours on it are at least 0.5rem apart. */
async function expectOneLine(page: Page, where: string): Promise<void> {
  const { sections, codes, cv } = await barLinks(page);
  const line = [...sections, ...codes, cv];
  expect(onOneLine(line), `one line, ${where}`).toBe(true);
  for (const [at, box] of line.slice(1).entries()) {
    const gap = box.x - line[at]!.x - line[at]!.width;
    expect(gap, `from link ${at + 1} to the next, ${where}`).toBeGreaterThanOrEqual(8);
  }
  await expectRoom(page, where);
}

test.describe('the language switch', () => {
  for (const { locale, page: kind, path } of PAGES) {
    test(`names its links on ${path}`, async ({ page }) => {
      await page.goto(path);
      const links = languages(page, locale).getByRole('link');
      await expect(links).toHaveCount(2);
      for (const [at, code] of LOCALES.entries()) {
        const link = links.nth(at);
        await expect(link).toHaveAccessibleName(codeName(locale, code));
        await expect(link).toHaveAttribute('href', LOCALE_INFO[code][kind]);
        await expect(link).toHaveAttribute('hreflang', LOCALE_INFO[code].lang);
        if (code === locale) await expect(link).toHaveAttribute('aria-current', 'true');
        else await expect(link).not.toHaveAttribute('aria-current');
      }
    });
  }

  test('names no language without a page', async ({ page }) => {
    for (const { path } of PAGES) {
      await page.goto(path);
      await expect(page.locator('.lang-switch'), path).toHaveCount(1);
      await expect(page.locator('.lang-switch'), path).not.toContainText('UA');
      await expect(page.locator('a[href^="/uk"]'), path).toHaveCount(0);
    }
  });

  test('stands only where the spec puts it', async ({ page }) => {
    for (const path of [
      '/contact/sent',
      '/es/contact/sent',
      '/contact/error?reason=invalid',
      '/no-such-page',
      '/fantasy',
      '/og/home',
    ]) {
      await page.goto(path);
      await expect(page.getByText('Oleksandr Usenko').first(), path).toBeVisible();
      await expect(page.locator('.lang-switch'), path).toHaveCount(0);
    }
  });

  test('marks the current code by more than color', async ({ page }) => {
    const HEADING = 'rgb(243, 234, 214)';
    for (const { page: kind, path } of PAGES) {
      await page.emulateMedia({ forcedColors: 'none' });
      await page.goto(path);
      await expect(current(page), path).toHaveCSS('text-decoration-line', 'underline');
      await expect(other(page), path).toHaveCSS('text-decoration-line', 'none');
      if (kind === 'home') {
        await expect(current(page), path).toHaveCSS('color', HEADING);
        await expect(other(page), path).not.toHaveCSS('color', HEADING);
      }
      await page.emulateMedia({ forcedColors: 'active' });
      await expect(current(page), `${path} in forced colors`).toHaveCSS('text-decoration-line', 'underline');
      await expect(other(page), `${path} in forced colors`).toHaveCSS('text-decoration-line', 'none');
    }
  });

  for (const locale of LOCALES) {
    const { home } = LOCALE_INFO[locale];

    test(`fits a phone on ${home}`, async ({ page }) => {
      /** The boxes of the Formal | Fantasy switch and of its two links. */
      const modes = () => boxesOf(page.locator('.mode-switch, .mode-switch a'));
      await open(page, '/fantasy');
      const onTheSheet: Box[][] = [];
      for (const width of PHONES) {
        await resize(page, width);
        onTheSheet.push(await modes());
      }

      await open(page, home);
      for (const [at, width] of PHONES.entries()) {
        const where = `${home} at ${width}px`;
        await resize(page, width);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBeLessThanOrEqual(width);
        await expectRoom(page, where);
        await expect(other(page), where).toBeVisible();
        expect(await stageOf(page), where).toBe(STAGE[STAGES[width]!]);
        // The longest words of the section links, too, fit their line on every phone but the narrowest.
        const sections = await boxesOf(page.locator('.site-nav a'));
        if (width >= SECTIONS_FIT_FROM) expect(onOneLine(sections), `the section links on one line, ${where}`).toBe(true);
        const here = await modes();
        expect(here).toHaveLength(3);
        for (const [part, box] of here.entries()) {
          for (const side of ['x', 'y', 'width', 'height'] as const) {
            const moved = Math.abs(box[side] - onTheSheet[at]![part]![side]);
            expect(moved, `${['the switch', 'Formal', 'Fantasy'][part]}: ${side}, ${where}`).toBeLessThanOrEqual(0.5);
          }
        }
      }
    });

    test(`fits enlarged text on ${home}`, async ({ page }) => {
      await setTextSize(page, 32);
      await open(page, home);
      await resize(page, 320);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('32px');
      expect(await stageOf(page)).toBe(STAGE['own line']);
      await expectRoom(page, home);
    });

    test(`takes one line on ${home} where everything fits it`, async ({ page }) => {
      await open(page, home);
      for (const width of [BAR_FROM.oneLine, 1280]) {
        await resize(page, width);
        await expectOneLine(page, `${home} at ${width}px`);
      }
      await resize(page, BAR_FROM.oneLine - 1);
      const { sections, codes, cv } = await barLinks(page);
      expect(onOneLine([...codes, cv]), 'the codes beside the CV link').toBe(true);
      expect(onOneLine(sections), 'the section links on a line').toBe(true);
      expect(sections[0]!.y, 'which is below').toBeGreaterThanOrEqual(cv.y + cv.height);
    });

    test(`takes one line on ${home} beside a scrollbar that takes room`, async ({ playwright, baseURL }) => {
      // Playwright hides scrollbars. One that takes room counts in a media query's width, and the bar doesn't get it.
      const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
      try {
        const page = await browser.newPage({ baseURL });
        await open(page, home);
        await resize(page, BAR_FROM.oneLine);
        const scrollbar = await page.evaluate(() => innerWidth - document.documentElement.clientWidth);
        test.skip(scrollbar === 0, 'This browser draws its scrollbar over the page.');
        await expectOneLine(page, `${home} at ${BAR_FROM.oneLine}px, ${scrollbar} of them the scrollbar's`);
      } finally {
        await browser.close();
      }
    });

    // One window of each stage. The code that steps aside is no stop between two others.
    for (const width of [320, BAR_FROM.otherCode, BAR_FROM.bothCodes, BAR_FROM.oneLine]) {
      test(`comes in the keyboard's order on ${home} at ${width}px`, async ({ page }) => {
        await open(page, home);
        await resize(page, width);
        const words = wordsFor(locale).header;
        await page.locator('.site-nav').getByRole('link', { name: words.contact, exact: true }).focus();
        const aside = STAGES[width] === 'other only' ? locale : undefined;
        for (const next of [
          ...LOCALES.filter((code) => code !== aside).map((code) =>
            page.locator(`.lang-switch a[hreflang="${LOCALE_INFO[code].lang}"]`),
          ),
          page.getByRole('banner').getByRole('link', { name: words.cv, exact: true }),
          page.getByRole('link', { name: 'Formal', exact: true }),
        ]) {
          await page.keyboard.press('Tab');
          await expect(next).toBeFocused();
        }
      });
    }
  }

  test('changes the language and plays nothing', async ({ page }) => {
    const errors = pageErrors(page);
    await page.goto('/');
    await revealed(page);
    for (const [from, to] of [['en', 'es'], ['es', 'en']] as const) {
      await languages(page, from).getByRole('link', { name: codeName(from, to) }).click();
      await expect(page).toHaveURL(LOCALE_INFO[to].home);
      await expect(arrival(page)).toHaveAttribute('lang', LOCALE_INFO[to].lang);
      await expect(arrival(page)).toHaveAttribute('data-arrival', 'none');
      await settled(page);
    }
    expect(errors).toEqual([]);
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('changes the language', async ({ page }) => {
      await page.goto('/');
      for (const [from, to] of [['en', 'es'], ['es', 'en']] as const) {
        await languages(page, from).getByRole('link', { name: codeName(from, to) }).click();
        await expect(page).toHaveURL(LOCALE_INFO[to].home);
        await expect(page.locator('html')).toHaveAttribute('lang', LOCALE_INFO[to].lang);
      }
    });
  });

  test('fits the CV pages, and leads from one to the other', async ({ page }) => {
    for (const { path } of PAGES.filter(({ page: kind }) => kind === 'cv')) {
      await open(page, path);
      for (const width of [320, 1280]) {
        await resize(page, width);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const links = await page.locator('.cv-bar a').all();
        const boxes = await Promise.all(links.map(boxOf));
        for (const [at, box] of boxes.entries()) {
          for (const next of boxes.slice(at + 1)) expect(overlaps(box, next), `${path} at ${width}px`).toBe(false);
        }
        for (const code of await boxesOf(page.locator('.lang-switch a'))) {
          expect(Math.min(code.width, code.height), `a code on ${path} at ${width}px`).toBeGreaterThanOrEqual(24);
        }
      }
    }
    await languages(page, 'es').getByRole('link', { name: codeName('es', 'en') }).click();
    await expect(page).toHaveURL('/cv');
    await languages(page, 'en').getByRole('link', { name: codeName('en', 'es') }).click();
    await expect(page).toHaveURL('/es/cv');
  });

  test('keeps each code on a CV page 24 px high whatever its line height', async ({ page }) => {
    for (const { path } of PAGES.filter(({ page: kind }) => kind === 'cv')) {
      await open(page, path);
      await page.addStyleTag({ content: '.lang-switch a { line-height: 1 !important; }' });
      for (const { height } of await boxesOf(page.locator('.lang-switch a'))) {
        expect(height, path).toBeGreaterThanOrEqual(24);
      }
    }
  });

  test("doesn't print", async ({ page }) => {
    for (const { path } of PAGES.filter(({ page: kind }) => kind === 'cv')) {
      await page.goto(path);
      await expect(page.locator('.lang-switch'), path).toBeVisible();
      await page.emulateMedia({ media: 'print' });
      await expect(page.locator('.lang-switch'), path).toBeHidden();
      await page.emulateMedia({ media: 'screen' });
    }
  });

  for (const { path } of PAGES) {
    test(`leaves ${path} without accessibility violations`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('.lang-switch')).toBeVisible();
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});

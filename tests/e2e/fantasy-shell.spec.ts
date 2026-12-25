import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, test } from '@playwright/test';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import { statTotals } from '../../src/lib/fantasy/sheet';
import { barOf, expectOutlinesInside } from '../helpers/bar';
import { type Box, inside, overlaps } from '../helpers/boxes';
import { expectExternalLinksOpenInNewTab } from '../helpers/external-links';
import { expectCurrentLinkFilled, expectFrameLine } from '../helpers/forced-colors';
import { twoFrames } from '../helpers/frames';
import { PHONE_PATTERN } from '../helpers/phone';
import { loadedCount } from '../helpers/pictures';

test.describe('the character sheet shell', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/fantasy');
  });

  test('introduces the character', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Oleksandr Usenko');
    await expect(page.getByText('<Looking for Guild>', { exact: true })).toBeVisible();
    await expect(
      page.getByText('Level 99 Keyboard Warrior, Refactoring specialization. Realm: Localhost', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Flask of Espresso: focus +20% for 1 hour', { exact: true })).toBeVisible();
  });

  test('opens main with the character header', async ({ page }) => {
    // The skip link lands on main, so the name is the first thing it reaches.
    await expect(page.locator('main > .character-header:first-child h1')).toHaveText('Oleksandr Usenko');
  });

  test('stays out of search, with its own address', async ({ page }) => {
    await expect(page).toHaveTitle('Oleksandr Usenko, character sheet');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://oleksandr-usenko.com/fantasy');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test("shares the character sheet's own image", async ({ page }) => {
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/og\/fantasy\.png$/);

    // The page `pnpm assets` screenshots into that image: out of search, exactly the card, every gear icon on it.
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.goto('/og/fantasy');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    const card = page.locator('.og-card');
    await expect(card).toBeVisible();
    expect(await card.boundingBox()).toEqual({ x: 0, y: 0, width: 1200, height: 630 });
    const size = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    }));
    expect(size).toEqual({ width: 1200, height: 630 });
    const pictures = page.locator('.og-card .og-frame img');
    await expect(pictures).toHaveCount(fantasy.gear.length);
    await expect.poll(() => loadedCount(pictures)).toBe(fantasy.gear.length);

    // Grouped as on the sheet: a column down each side, and the weapons at the foot.
    const frames = await page.locator('.og-card .og-frame').evaluateAll((all) =>
      all.map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return { x, y, width, height };
      }),
    );
    const across = frames.map((box) => box.x + box.width / 2);
    expect(across.filter((x) => x < 200)).toHaveLength(8);
    expect(across.filter((x) => x > 1000)).toHaveLength(8);

    // The card hides its overflow, so the size above can't see clipped text: each line's text, measured by a range over
    // it rather than its block, stays inside the card's inner outline and clear of every other line.
    await page.evaluate(() => document.fonts.ready);
    const { frame, lines } = await card.evaluate((element) => {
      const style = getComputedStyle(element);
      const inset = -parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
      const box = element.getBoundingClientRect();
      const range = document.createRange();
      return {
        frame: { x: box.x + inset, y: box.y + inset, width: box.width - 2 * inset, height: box.height - 2 * inset },
        lines: [...element.querySelectorAll('h1, p')].map((line) => {
          range.selectNodeContents(line);
          const { x, y, width, height } = range.getBoundingClientRect();
          return { text: line.textContent ?? '', box: { x, y, width, height } };
        }),
      };
    });
    expect(lines.length).toBe(4);
    for (const [index, { text, box }] of lines.entries()) {
      expect(inside(box, frame), `"${text}" inside the outline`).toBe(true);
      for (const other of lines.slice(index + 1)) {
        expect(overlaps(box, other.box), `"${text}" clear of "${other.text}"`).toBe(false);
      }
    }
    for (const [index, box] of frames.entries()) {
      const name = fantasy.gear[index]!.name;
      expect(inside(box, frame), `${name} inside the outline`).toBe(true);
      for (const other of frames.slice(index + 1)) expect(overlaps(box, other), `${name} clear of the others`).toBe(false);
      for (const line of lines) expect(overlaps(box, line.box), `${name} clear of "${line.text}"`).toBe(false);
    }
    // The card's text is the page's innerText, which keeps visually hidden words: every word on it must be one you see.
    await expect(page.locator('.visually-hidden')).toHaveCount(0);
  });

  test('has the tab bar and the switch', async ({ page }) => {
    const character = page
      .getByRole('navigation', { name: 'Character sheet' })
      .getByRole('link', { name: 'Character', exact: true });
    await expect(character).toHaveAttribute('href', '/fantasy');
    await expect(character).toHaveAttribute('aria-current', 'page');

    const modes = page.getByRole('navigation', { name: 'Site mode' });
    const formal = modes.getByRole('link', { name: 'Formal', exact: true });
    await expect(formal).toHaveAttribute('href', '/');
    await expect(formal).not.toHaveAttribute('aria-current');
    // The switch marks a mode, not the page.
    const current = modes.getByRole('link', { name: 'Fantasy', exact: true });
    await expect(current).toHaveAttribute('href', '/fantasy');
    await expect(current).toHaveAttribute('aria-current', 'true');
  });

  test('fills the current tab and the current mode in forced colors', async ({ page }) => {
    await expectCurrentLinkFilled(page.getByRole('navigation', { name: 'Character sheet' }));
    await expectCurrentLinkFilled(page.getByRole('navigation', { name: 'Site mode' }));
    await expectFrameLine(barOf(page));
    // On a phone the browser drops the bar's gold rule there, which is a background: the diamond goes with it.
    await page.setViewportSize({ width: 390, height: 800 });
    const diamond = () => barOf(page).evaluate((bar) => getComputedStyle(bar, '::before').content);
    expect(await diamond()).toBe('none');
    await page.emulateMedia({ forcedColors: 'none' });
    expect(await diamond()).not.toBe('none');
  });

  test('keeps the switch clear of the tabs', async ({ page }) => {
    await page.evaluate(() => document.fonts.ready);
    const tabs = await page.getByRole('navigation', { name: 'Character sheet' }).getByRole('link').all();
    expect(tabs.length).toBe(5);
    for (const width of [320, 360, 390, 768, 899, 900, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await twoFrames(page);
      const modes = await page.getByRole('navigation', { name: 'Site mode' }).boundingBox();
      expect(modes, `the switch at ${width}px`).not.toBeNull();
      const tops: number[] = [];
      for (const tab of tabs) {
        const box = await tab.boundingBox();
        expect(box, `a tab at ${width}px`).not.toBeNull();
        expect(overlaps(modes!, box!), `${await tab.textContent()} at ${width}px`).toBe(false);
        tops.push(box!.y);
      }
      // One line with the switch from 900 px; narrower, the switch's line comes first and the tabs wrap under it.
      const under = Math.min(...tops) - (modes!.y + modes!.height);
      if (width >= 900) expect(new Set(tops).size, `the tabs' lines at ${width}px`).toBe(1);
      else expect(under, `the tabs under the switch at ${width}px`).toBeGreaterThanOrEqual(0);
    }
  });

  test('frames the bar as wide as the sheet', async ({ page }) => {
    const edges = async (part: Locator) => {
      const { x, width } = (await part.boundingBox())!;
      return [x, x + width];
    };
    const bars: Box[] = [];
    for (const width of [390, 1280, 1890]) {
      await page.setViewportSize({ width, height: 800 });
      await twoFrames(page);
      const [left, right] = await edges(barOf(page));
      const [sheetLeft, sheetRight] = await edges(page.locator('.character-header'));
      expect(Math.abs(left! - sheetLeft!), `the left edges at ${width}px`).toBeLessThanOrEqual(0.5);
      expect(Math.abs(right! - sheetRight!), `the right edges at ${width}px`).toBeLessThanOrEqual(0.5);
      bars.push((await barOf(page).boundingBox())!);
    }
    // A contact result page has the same bar, without the character header.
    await page.goto('/fantasy/sent');
    await expect(page.locator('.character-header')).toHaveCount(0);
    expect(await barOf(page).boundingBox()).toEqual(bars.at(-1));
  });

  test('keeps the air above the bar inside the page', async ({ page }) => {
    // Collapsed through the body, the frame's top margin would push the page's background down, and make a page that
    // fits the window scroll.
    await page.setViewportSize({ width: 1280, height: 1400 });
    await page.goto('/fantasy/sent');
    const { top, bar, height } = await page.evaluate(() => ({
      top: document.body.getBoundingClientRect().top,
      bar: document.querySelector('.fantasy-bar')!.getBoundingClientRect().top,
      height: document.documentElement.scrollHeight,
    }));
    expect({ top, height }).toEqual({ top: 0, height: 1400 });
    expect(bar).toBeGreaterThan(0);
  });

  test("keeps a focused link's outline inside the frame", async ({ page }) => {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await test.step(`at ${width}px`, () => expectOutlinesInside(page));
    }
  });

  test('shows the attributes', async ({ page }) => {
    const panel = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Attributes', exact: true }) });
    // What the gear adds up to, the main stats and then the secondary ones; under it, the character's statistics.
    const { main, secondary } = statTotals(fantasy);
    const totals = [...main, ...secondary].map(({ name, value }) => ({ label: name, value: String(value) }));
    const rows = [...totals, ...fantasy.statistics];
    await expect(panel.locator('dt')).toHaveText(rows.map((row) => row.label));
    await expect(panel.locator('dd')).toHaveText(rows.map((row) => row.value));
    await expect(panel.locator('.stat-totals').locator('dt')).toHaveText(totals.map((row) => row.label));
    await expect(panel.locator('h3')).toHaveText(['Statistics']);
    const statistics = panel.locator('h3 + dl');
    await expect(statistics.locator('dt')).toHaveText(fantasy.statistics.map((row) => row.label));
    // Each label and its value sit together, in their own row of the list.
    for (const { label, value } of rows) {
      await expect(panel.locator('dl > div').filter({ has: page.getByText(label, { exact: true }) })).toContainText(value);
    }
  });

  test("stands the gear's main totals beside the secondary ones", async ({ page }) => {
    await page.evaluate(() => document.fonts.ready);
    // Beside the equipment the panel is at its narrowest; at 865 px it shares its row with the raids.
    for (const width of [865, 1200, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const [main, secondary] = await page
        .locator('.stat-totals dl')
        .evaluateAll((lists) => lists.map((list) => list.getBoundingClientRect().toJSON() as DOMRect));
      expect(secondary!.top, `the two lists' tops at ${width}px`).toBe(main!.top);
      expect(secondary!.left, `the two lists side by side at ${width}px`).toBeGreaterThan(main!.right);
      // Each name keeps off its number, which stays in its own list.
      const tight = await page.locator('.stat-totals .stat').evaluateAll((rows) =>
        rows.flatMap((row) => {
          const name = document.createRange();
          name.selectNodeContents(row.querySelector('dt')!);
          const value = row.querySelector('dd')!.getBoundingClientRect();
          const fits = value.left - name.getBoundingClientRect().right >= 4;
          return fits && value.right <= row.getBoundingClientRect().right + 0.5 ? [] : [row.textContent];
        }),
      );
      expect(tight, `rows without room at ${width}px`).toEqual([]);
    }
  });

  test('gives a way to write', async ({ page }) => {
    const footer = page.getByRole('contentinfo');
    await expect(footer.locator(`a[href="mailto:${cv.identity.email}"]`)).toBeVisible();
    await expect(footer.getByRole('link', { name: 'CV', exact: true })).toHaveAttribute('href', '/cv');
    // With LinkedIn and GitHub that is all: the art is the site's own, so nobody is credited (site spec §7.5).
    await expect(footer.getByRole('link')).toHaveCount(4);
  });

  test('keeps the email address out of the HTML', async ({ request }) => {
    const html = await (await request.get('/fantasy')).text();
    expect(html).not.toContain(cv.identity.email);
  });

  test('opens links to other sites in a new tab', async ({ page }) => {
    // LinkedIn and GitHub, in the footer.
    await expectExternalLinksOpenInNewTab(page, 2);
  });

  test('preloads every font its first screen is set in', async ({ page }) => {
    // A font that arrives after the first paint swaps in and moves what follows it: a layout shift.
    const preloaded = await page.evaluate(() => {
      const hrefs = [...document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="font"]')].map(
        (link) => new URL(link.href).pathname,
      );
      const faces: string[] = [];
      for (const sheet of [...document.styleSheets]) {
        for (const rule of [...sheet.cssRules]) {
          if (!(rule instanceof CSSFontFaceRule)) continue;
          const src = rule.style.getPropertyValue('src');
          if (!hrefs.some((href) => src.includes(href))) continue;
          // Astro names each face "<family>-<hash>".
          const family = rule.style
            .getPropertyValue('font-family')
            .replace(/["']/g, '')
            .replace(/-[0-9a-f]{8,}$/, '');
          faces.push(`${family} ${rule.style.getPropertyValue('font-weight')}`);
        }
      }
      return faces.sort();
    });
    expect(preloaded).toEqual(['Cinzel 600', 'Karla 400', 'Karla 600']);
  });

  test('skip link moves focus to the main content', async ({ page }) => {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
  });

  test('shows no phone number', async ({ page }) => {
    expect(await page.locator('body').innerText()).not.toMatch(PHONE_PATTERN);
  });

  test('headings never skip a level', async ({ page }) => {
    await expect(page.locator('h1')).toHaveCount(1);
    const levels = await page
      .locator('h1, h2, h3, h4, h5, h6')
      .evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeLessThanOrEqual(levels[i - 1]! + 1);
  });

  test('no horizontal overflow at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/fantasy');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('has no accessibility violations', async ({ page }) => {
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(results.violations, `at ${width}px`).toEqual([]);
    }
  });
});

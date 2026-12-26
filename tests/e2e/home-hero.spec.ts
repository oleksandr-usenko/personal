import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { cv } from '../../src/data/cv';
import { wordsFor } from '../../src/data/words';
import { barOf, expectOutlinesInside, wordsOf } from '../helpers/bar';
import { inside } from '../helpers/boxes';
import { expectCurrentLinkFilled, expectFrameLine } from '../helpers/forced-colors';
import { twoFrames } from '../helpers/frames';

test.describe('home hero', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('introduces me with headline and availability', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Oleksandr Usenko');
    await expect(page.getByText(cv.identity.headline, { exact: true })).toBeVisible();
    await expect(
      page.getByText('Available now for full-time roles and B2B contracts, from Valencia (CET)', { exact: true }),
    ).toBeVisible();
  });

  test('offers contact and the CV download', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Write to me' })).toHaveAttribute('href', '#contact');
    const download = page.getByRole('link', { name: 'Download CV (PDF)' });
    await expect(download).toHaveAttribute('href', '/oleksandr-usenko-cv.pdf');
    await expect(download).toHaveAttribute('download', 'Oleksandr_Usenko_CV.pdf');
  });

  test('preloads every font its first screen is set in', async ({ page }) => {
    // A font that arrives after the first paint swaps in and moves the hero's buttons: a layout shift.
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
    expect(preloaded).toEqual(['Cormorant Garamond 600', 'Karla 400', 'Karla 600']);
  });

  test('shows the portrait photo in the gold ring, at the sizes the ring needs', async ({ page }) => {
    const photo = page.getByRole('img', { name: `Portrait of ${cv.identity.name}` });
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(photo).toHaveAttribute('srcset', /170w.*340w/);
    await expect(page.getByTestId('portrait-monogram')).toHaveCount(0);
  });

  test('names each skill tag with its tier', async ({ page }) => {
    const tags = page.getByTestId('skill-tags').getByRole('listitem');
    await expect(tags).toHaveCount(cv.skillTags.length);
    await expect(tags.filter({ hasText: 'React, core skill' }).first()).toBeAttached();
    for (const tag of cv.skillTags) {
      const label = { core: 'core skill', strong: 'strong skill', working: 'working knowledge' }[tag.tier];
      await expect(tags.filter({ hasText: new RegExp(`^${tag.name}, ${label}$`) })).toHaveCount(1);
    }
  });

  test('shows the skill tags without a legend, strongest first', async ({ page }) => {
    await expect(page.getByTestId('skill-legend')).toHaveCount(0);
    await expect(page.locator('.hero')).not.toContainText('Edge color');
    // With no legend, the order is the only visible hint of depth besides the color: core, then strong, then working.
    const tiers = await page
      .getByTestId('skill-tags')
      .getByRole('listitem')
      .evaluateAll((tags) => tags.map((tag) => ['core', 'strong', 'working'].findIndex((t) => tag.classList.contains(`tag-${t}`))));
    expect(tiers).toHaveLength(cv.skillTags.length);
    expect(tiers).not.toContain(-1);
    expect(tiers).toEqual([...tiers].sort());
  });

  test('offers the switch to fantasy mode', async ({ page }) => {
    const modes = page.getByRole('navigation', { name: 'Site mode' });
    await expect(modes.getByRole('link', { name: 'Formal', exact: true })).toHaveAttribute('aria-current', 'true');
    const fantasy = modes.getByRole('link', { name: 'Fantasy', exact: true });
    await expect(fantasy).toHaveAttribute('href', '/fantasy');
    await expect(fantasy).not.toHaveAttribute('aria-current');
  });

  test('fills the current mode in forced colors', async ({ page }) => {
    await expectCurrentLinkFilled(page.getByRole('navigation', { name: 'Site mode' }));
    await expectFrameLine(barOf(page));
  });

  test("starts the section links on the content's edge in a wide window", async ({ page }) => {
    await page.evaluate(() => document.fonts.ready);
    const portfolio = async (width: number) => {
      await page.setViewportSize({ width, height: 800 });
      await twoFrames(page);
      const [first] = await wordsOf(page.locator('.site-nav a'));
      expect(first!.text).toBe('Portfolio');
      return first!.box;
    };
    for (const width of [1280, 1890]) {
      const { x } = await portfolio(width);
      const content = (await page.locator('.hero-intro').boundingBox())!.x;
      expect(Math.abs(x - content), `"Portfolio" on the content's edge at ${width}px`).toBeLessThanOrEqual(0.5);
    }
    // On a phone the links stand just inside the frame, which is then as wide as they are.
    expect(inside(await portfolio(390), (await barOf(page).boundingBox())!)).toBe(true);
  });

  test("keeps a focused link's outline inside the frame", async ({ page }) => {
    for (const [path, locale] of [['/', 'en'], ['/es', 'es']] as const) {
      await page.goto(path);
      const { skipLink } = wordsFor(locale).layout;
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 800 });
        await test.step(`${path} at ${width}px`, () => expectOutlinesInside(page, skipLink));
      }
    }
  });

  test('keeps the plain header where there is no switch', async ({ page }) => {
    await expect(barOf(page)).not.toHaveCSS('border-top-width', '0px');
    for (const path of ['/no-such-page', '/contact/sent']) {
      await page.goto(path);
      await expect(barOf(page), path).toHaveCSS('border-top-width', '0px');
    }
  });

  test('fits the switch at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    const fantasy = page.getByRole('navigation', { name: 'Site mode' }).getByRole('link', { name: 'Fantasy', exact: true });
    await expect(fantasy).toBeVisible();
    const isFocused = () => fantasy.evaluate((link) => link === document.activeElement);
    for (let presses = 0; presses < 20 && !(await isFocused()); presses++) await page.keyboard.press('Tab');
    await expect(fantasy).toBeFocused();
    await expect(fantasy).not.toHaveCSS('outline-style', 'none');
  });

  test('no horizontal overflow at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(320);
  });

  test('has no accessibility violations', async ({ page }) => {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });
});

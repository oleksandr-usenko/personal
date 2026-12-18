import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectExternalLinksOpenInNewTab } from '../helpers/external-links';

test.describe('an unknown address', () => {
  test('answers 404 with a way back to the site', async ({ page }) => {
    const response = await page.goto('/no-such-page');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    const main = page.locator('main');
    await expect(main.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
    await expect(main.getByRole('link', { name: 'Read the CV' })).toHaveAttribute('href', '/cv');
    await expect(main.getByRole('link', { name: 'Write to me' })).toHaveAttribute('href', '/#contact');
  });

  test("opens the footer's LinkedIn and GitHub links in a new tab", async ({ page }) => {
    await page.goto('/no-such-page');
    await expectExternalLinksOpenInNewTab(page, 2);
  });

  test('has no accessibility violations and fits 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/no-such-page');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });
});

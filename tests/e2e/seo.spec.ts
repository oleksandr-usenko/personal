import { expect, test } from '@playwright/test';
import { alternatesOn } from '../helpers/alternates';

test.describe('home page head and basics', () => {
  for (const path of ['/', '/cv']) {
    test(`${path} names a favicon that loads`, async ({ page, request }) => {
      await page.goto(path);
      await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg');
      const icon = await request.get('/favicon.svg');
      expect(icon.status()).toBe(200);
      expect(icon.headers()['content-type']).toContain('image/svg+xml');
    });
  }

  test('has the title, canonical URL and social image', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Oleksandr Usenko, senior frontend engineer');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://oleksandr-usenko.com/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/og\/home\.png$/);
  });

  // Written out, so that a wrong address in the languages' list shows (translations spec §8).
  // Ukrainian's readers get the English CV, so no CV page names it.
  for (const [path, spanish, ukrainian] of [['/', '/es', '/uk'], ['/cv', '/es/cv']] as const) {
    test(`${path} names its language and the same page in the others`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_US');
      expect(await alternatesOn(page)).toEqual([
        { hreflang: 'en', href: `https://oleksandr-usenko.com${path}` },
        { hreflang: 'es', href: `https://oleksandr-usenko.com${spanish}` },
        ...(ukrainian ? [{ hreflang: 'uk', href: `https://oleksandr-usenko.com${ukrainian}` }] : []),
        { hreflang: 'x-default', href: `https://oleksandr-usenko.com${path}` },
      ]);
    });
  }

  for (const path of ['/contact/sent', '/contact/error', '/fantasy', '/fantasy/error', '/no-such-page']) {
    test(`${path} names its language and no other page`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_US');
      expect(await alternatesOn(page)).toEqual([]);
    });
  }

  test('has one Person in structured data', async ({ page }) => {
    await page.goto('/');
    const blocks = page.locator('script[type="application/ld+json"]');
    await expect(blocks).toHaveCount(1);
    const ld = JSON.parse((await blocks.first().textContent()) ?? '{}');
    expect(ld['@type']).toBe('Person');
  });

  test('skip link moves focus to the main content', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
  });

  test('keeps the email address out of the HTML but gives visitors a mailto link', async ({ page, request }) => {
    const html = await (await request.get('/')).text();
    expect(html).not.toContain('olexandr.usenko@gmail.com');
    await page.goto('/');
    await expect(page.locator('a[href="mailto:olexandr.usenko@gmail.com"]').first()).toBeVisible();
  });
});

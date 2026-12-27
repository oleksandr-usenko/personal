import { expect, type Page } from '@playwright/test';

// What a page loads only after its first paint (ADR 3): its scripts in the late template, and on the sheet the island.

/** How long `openHeld` holds the first paint back, in ms. */
export const HOLD_MS = 1500;

/**
 * Opens `path` with its first paint held back: a render-blocking script that answers late holds the first frame while the
 * main thread idles, as a cold browser's shader compiles do.
 */
export async function openHeld(page: Page, path: string): Promise<void> {
  await page.route('**/__hold-first-paint.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, HOLD_MS));
    await route.fulfill({ contentType: 'text/javascript', body: '' });
  });
  await page.route(
    (url) => url.pathname === path,
    async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      expect(html).toContain('<head>');
      const held = html.replace('<head>', '<head><script async blocking="render" src="/__hold-first-paint.js"></script>');
      await route.fulfill({ status: response.status(), contentType: 'text/html', body: held });
    },
  );
  await page.goto(path);
}

/**
 * Waits until a home page's scripts have taken over: they load after the first paint, and until then the form is a plain
 * post, a tile a plain link, and the switch gets nothing ready for the haze. The form and the portfolio are each marked by
 * their own script. The haze's warm-up has no mark: it runs in one go with the covers' script, so theirs says it too.
 */
export async function homeReady(page: Page): Promise<void> {
  await page.locator('form[data-contact-form][data-enhanced]').waitFor({ timeout: 15_000 });
  await page.locator('#portfolio[data-enhanced]').waitFor({ timeout: 15_000 });
}

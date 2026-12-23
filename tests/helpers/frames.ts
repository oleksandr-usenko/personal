import type { Page } from '@playwright/test';

/**
 * Waits for the page to draw two frames. By then whatever the last action set off has reached the screen: a state change
 * is rendered, a scroll-driven animation follows the new scroll position, a link's jump has moved the focus.
 */
export async function twoFrames(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

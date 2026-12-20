import type { Page } from '@playwright/test';

/**
 * Waits until every island on the page has hydrated: Astro drops an island's `ssr` attribute once its framework has
 * taken over the markup. The first visit to a cold dev server compiles React, so it gets time.
 */
export async function islandsReady(page: Page): Promise<void> {
  await page.waitForFunction(() => document.querySelector('astro-island[ssr]') === null, undefined, {
    timeout: 30_000,
  });
}

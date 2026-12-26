import { expect, type Page } from '@playwright/test';

// How a page that opts in to the view transition arrives (site spec §7.1): it marks what it decided on <html>.

/** The element that holds `data-arrival`. */
export const arrival = (page: Page) => page.locator('html');

/** Waits until the page has been revealed: one that hasn't may start no transition when it is left. */
export const revealed = (page: Page) => expect(arrival(page)).toHaveAttribute('data-arrival', /./);

/** Collects the errors nothing on the page handles, from now on. */
export function pageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Waits until an unhandled rejection of this arrival would have been reported: a little after the page has loaded. */
export async function settled(page: Page): Promise<void> {
  await page.waitForLoadState('load');
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)));
}

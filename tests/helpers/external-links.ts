import { expect, type Page } from '@playwright/test';
import { SITE_URL } from '../../src/lib/site';

/**
 * Every visible link to another site opens in a new tab, tells a screen reader so, and gives that site no handle on
 * this page (`rel="noopener noreferrer"`).
 */
export async function expectExternalLinksOpenInNewTab(page: Page, atLeast: number): Promise<void> {
  const links = await page
    .locator(`a[href^="http"]:not([href^="${SITE_URL}"])`)
    .filter({ visible: true })
    .all();
  expect(links.length).toBeGreaterThanOrEqual(atLeast);
  for (const link of links) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link).toHaveAccessibleName(/ \(opens in a new tab\)$/);
  }
}

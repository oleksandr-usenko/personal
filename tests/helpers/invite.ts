import type { Page } from '@playwright/test';

/**
 * Waits until the Guild invite panel's scripts have taken over: they load after the first paint, and until then the call
 * to it is a plain link and its form a plain post. `guild-invite.ts`, the last to run, marks the panel.
 */
export async function inviteReady(page: Page): Promise<void> {
  await page.locator('#guild-invite[data-enhanced]').waitFor({ timeout: 15_000 });
}

import type { Page } from '@playwright/test';

/**
 * Waits until the Guild invite panel's scripts have taken over: they load after the first paint, and until then the call
 * to it is a plain link and its form a plain post. Each leaves a mark of its own, the form's on the form and
 * `guild-invite.ts` on the panel, and either can come without the other.
 */
export async function inviteReady(page: Page): Promise<void> {
  await page.locator('#guild-invite form[data-enhanced]').waitFor({ timeout: 15_000 });
  await page.locator('#guild-invite[data-enhanced]').waitFor({ timeout: 15_000 });
}

import type { Locator, Page } from '@playwright/test';

/** Waits for an element's own animations to end, so its box is where it comes to rest. */
export async function settled(locator: Locator): Promise<void> {
  await locator.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
}

type Point = { x: number; y: number };

/**
 * Moves the mouse in a straight line from `from` to `to`, a pixel per move, as a slow hand does: a gap of one pixel
 * that lets the pointer leave an item shows, where coarse steps would jump over it.
 */
export async function walk(page: Page, from: Point, to: Point): Promise<void> {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))));
  for (let step = 0; step <= steps; step++) {
    await page.mouse.move(from.x + ((to.x - from.x) * step) / steps, from.y + ((to.y - from.y) * step) / steps);
  }
}

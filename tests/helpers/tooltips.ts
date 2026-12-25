import type { Locator } from '@playwright/test';
import { NEAR, type Point } from '../../src/components/fantasy/tip-place';
import type { Box } from './boxes';

/** Waits for an element's own animations to end, so its box is where it comes to rest. */
export async function settled(locator: Locator): Promise<void> {
  await locator.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
}

/**
 * Whether a hovered card stands clear of the mouse's point `at`: its near edge `NEAR` px across from it, on either side,
 * give or take half a pixel. A hit test would prove nothing, since the card takes no pointer events.
 */
export function besidePoint(box: Box, at: Point): boolean {
  const gap = Math.max(box.x - at.x, at.x - (box.x + box.width));
  return Math.abs(gap - NEAR) <= 0.5;
}

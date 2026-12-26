import type { Page } from '@playwright/test';
import { twoFrames } from './frames';

/** Sets the browser's own default text size, as its settings do: 16 px unless a visitor changes it. */
export async function setTextSize(page: Page, size: number): Promise<void> {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Page.setFontSizes', { fontSizes: { standard: size } });
}

/** Resizes the window. Until its next frame, Chromium may still size what is in vw by the old one. */
export async function resize(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 800 });
  await twoFrames(page);
}

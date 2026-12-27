import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import { sheetPage, sheetRows } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import { CV_TEXTS } from '../../src/data/cv-text';
import { wordsFor } from '../../src/data/words';

// The sheet a translation's reader gets (translations spec §5): a file of its own, opened from the disk as they open it.

const PATH = 'header.contact';
const rows = sheetRows(cv, CV_TEXTS.es, wordsFor('en'), wordsFor('es'), { ownCv: true });
const number = rows.findIndex(({ path }) => path === PATH) + 1;

test.beforeEach(async ({ page }, testInfo) => {
  const file = testInfo.outputPath('es.html');
  writeFileSync(file, sheetPage(rows, 'es'));
  await page.goto(pathToFileURL(file).href);
});

const change = (page: Page) => page.getByRole('textbox', { name: `Row ${number}, change to`, exact: true });
const button = (page: Page) => page.getByRole('button', { name: 'Copy my changes' });
const toCopy = (page: Page) => page.getByRole('textbox', { name: 'Your changes, to copy' });
/** Whether the page asks before it closes. */
const asksToStay = (page: Page) =>
  page.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true })));

test('copies what was typed, and asks before it closes only while something is left to copy', async ({ page }) => {
  expect(await asksToStay(page), 'untouched').toBe(false);
  await change(page).fill('Contacta\nconmigo');
  expect(await asksToStay(page), 'with a change typed in').toBe(true);

  await button(page).click();
  await expect(page.getByRole('status')).toContainText('Copied.');
  const copied = `Row ${number} (${PATH})\nNow: Contacto\nChange to: Contacta conmigo`;
  await expect(toCopy(page)).toHaveValue(copied);
  expect(await asksToStay(page), 'once it is copied').toBe(false);
  // Into another row's field, which says what the clipboard holds.
  const elsewhere = page.getByRole('textbox', { name: 'Row 1, change to', exact: true });
  await elsewhere.press('ControlOrMeta+V');
  await expect(elsewhere).toHaveValue(copied);
  expect(await asksToStay(page), 'with another change since').toBe(true);

  await elsewhere.fill('');
  await expect(toCopy(page), 'what was copied is out of date').toBeHidden();
  expect(await asksToStay(page), 'back to what was copied').toBe(false);
  await change(page).fill('');
  expect(await asksToStay(page), 'with every field empty again').toBe(false);
  await button(page).click();
  await expect(page.getByRole('status')).toContainText('There are no changes yet.');
  await expect(toCopy(page)).toBeHidden();
});

test('stacks its columns on a phone, each cell under its heading', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  const cells = await page.locator('tbody tr').nth(number - 1).locator('td').all();
  const boxes = await Promise.all(cells.map(async (cell) => (await cell.boundingBox())!));
  for (const [at, box] of boxes.slice(1).entries()) {
    expect(box.x, `the left edge of cell ${at + 2}`).toBe(boxes[0]!.x);
    expect(box.y, `cell ${at + 2} below the one before`).toBeGreaterThanOrEqual(boxes[at]!.y + boxes[at]!.height);
  }
  const headings = cells.map((cell) => cell.evaluate((td) => getComputedStyle(td, '::before').content));
  expect(await Promise.all(headings)).toEqual(['"Row"', '"Where"', '"English"', '"Spanish"', '"Change to"']);

  // Enough changes to fill the box they are copied from: the rows still have most of the window.
  for (const at of [1, 2, 3, 4]) await page.getByRole('textbox', { name: `Row ${at}, change to`, exact: true }).fill('X');
  await button(page).click();
  await expect(toCopy(page)).toBeVisible();
  expect((await page.locator('.send').boundingBox())!.height).toBeLessThan(640 / 2);
});

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { NEAR, type Point } from '../../src/components/fantasy/tip-place';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import { RARITY_LABELS, SLOTS, type SlotId } from '../../src/data/fantasy-schema';
import { inside, overlaps, type Box } from '../helpers/boxes';
import { twoFrames } from '../helpers/frames';
import { inviteReady } from '../helpers/invite';
import { islandsReady } from '../helpers/islands';
import { isIcon, loadedCount, pictureFacts } from '../helpers/pictures';
import { besidePoint, settled } from '../helpers/tooltips';

// The paper doll (site spec §7.3, §7.6): eighteen slots, each a real button whose tooltip follows the cursor on hover,
// where there is a mouse and room, and is pinned beside the slot by a click, a key or a tap, or at the foot of a narrow
// window; Escape, a press outside, focus leaving and Close shut it. Every item's facts are also in a closed list that
// works without the island.

function gear(slot: SlotId) {
  const item = fantasy.gear.find((candidate) => candidate.slot === slot);
  if (item === undefined) throw new Error(`no item in the slot "${slot}"`);
  return item;
}

const KEYBOARD = 'Keyboard of Two Migrations, Legendary, Main hand';
const keyboard = gear('main-hand');
const ring = gear('ring-1');

/** The button of the item in `slot`, not the Close button its tooltip may hold. */
const slotButton = (page: Page, slot: SlotId) => page.locator(`.item-sheet .slot[data-slot="${slot}"] > button`);
const tooltip = (page: Page) => page.locator('.item-sheet .tooltip');

/** The point of the item in `slot` that is `across` and `down` its box, from 0 to 1, in whole px as a mouse reports it. */
async function pointIn(page: Page, slot: SlotId, across = 0.5, down = 0.5): Promise<Point> {
  const box = (await page.locator(`.item-sheet .slot[data-slot="${slot}"]`).boundingBox())!;
  return { x: Math.round(box.x + box.width * across), y: Math.round(box.y + box.height * down) };
}

/** Puts the mouse on a point of the item in `slot`, without the scroll `hover()` may add, and says where that is. */
async function pointAt(page: Page, slot: SlotId, across?: number, down?: number): Promise<Point> {
  const at = await pointIn(page, slot, across, down);
  await page.mouse.move(at.x, at.y);
  await expect(tooltip(page)).toHaveAttribute('id', `tip-${slot}`);
  await twoFrames(page);
  return at;
}

/** Scrolls the page down, so that a card in the upper part of the sheet has room to spare below it. */
const scrollDown = (page: Page) => page.evaluate(() => scrollTo({ top: 200, behavior: 'instant' }));

/** Expects a card right of the point and below it, where a hovered one stands when the window has room there. */
function expectBelowRight(box: Box, at: Point): void {
  expect(Math.abs(box.x - (at.x + NEAR)), 'across from the point').toBeLessThanOrEqual(0.5);
  expect(Math.abs(box.y - (at.y + NEAR)), 'down from the point').toBeLessThanOrEqual(0.5);
}

async function open(page: Page, slot: SlotId): Promise<Locator> {
  await slotButton(page, slot).focus();
  await page.keyboard.press('Enter');
  const tip = tooltip(page);
  await expect(tip).toBeVisible();
  return tip;
}

test.describe('the paper doll', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/fantasy');
    expect(response?.status()).toBe(200);
    await islandsReady(page);
  });

  test('shows eighteen slots as buttons, named with rarity and slot', async ({ page }) => {
    const sheet = page.locator('.item-sheet');
    await expect(sheet.getByRole('button')).toHaveCount(18);
    await expect(sheet.getByRole('button', { name: KEYBOARD, exact: true })).toHaveCount(1);
  });

  test('explains the name colors in words', async ({ page }) => {
    const legend = page.getByTestId('rarity-legend');
    await expect(legend).toHaveText(/^Name color shows rarity/);
    for (const [rarity, label] of Object.entries(RARITY_LABELS)) {
      await expect(legend).toContainText(label);
      await expect(legend.locator(`.tone-${rarity}`)).toHaveText(label);
    }
  });

  test('opens a tooltip from the keyboard and closes it with Escape', async ({ page }) => {
    const button = page.locator('.item-sheet').getByRole('button', { name: KEYBOARD, exact: true });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');

    const tip = page.getByRole('group', { name: keyboard.name, exact: true });
    await expect(tip).toHaveAttribute('id', 'tip-main-hand');
    await expect(button).toHaveAttribute('aria-controls', 'tip-main-hand');
    for (const text of ['Legendary', 'Item level 496', 'Main hand', 'Keyboard']) {
      await expect(tip).toContainText(text);
    }
    // The make and model alone, without a label.
    await expect(tip.locator('.real')).toHaveText('SteelSeries Apex Pro');
    await expect(tip.locator('.item-stat')).toHaveText(['+42 Engineering', '+24 Performance']);

    await page.keyboard.press('Escape');
    await expect(tooltip(page)).toHaveCount(0);
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'false');

    await page.keyboard.press('Space');
    await expect(tip).toBeVisible();
  });

  test('places the keyboard’s tooltip inside the sheet, clear of the right column', async ({ page }) => {
    const tip = await open(page, 'main-hand');
    await settled(tip);
    expect(await tip.evaluate((el) => getComputedStyle(el).position)).toBe('absolute');

    const box = await tip.boundingBox();
    const sheet = await page.locator('.item-sheet').boundingBox();
    const right = await page.locator('[data-area="right"]').boundingBox();
    expect(box && sheet && right).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(sheet!.x);
    expect(box!.y).toBeGreaterThanOrEqual(sheet!.y);
    expect(box!.x + box!.width).toBeLessThanOrEqual(sheet!.x + sheet!.width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(sheet!.y + sheet!.height);
    expect(overlaps(box!, right!)).toBe(false);
  });

  test('keeps the lowest side slots’ tooltips clear of the weapons', async ({ page }) => {
    const weapon = (slot: SlotId) => page.locator(`.item-sheet .slot[data-slot="${slot}"]`);

    for (const slot of ['wrist', 'trinket-2'] as const) {
      const tip = await open(page, slot);
      await expect(tip).toHaveAttribute('id', `tip-${slot}`);
      await settled(tip);
      // Measured after it opened, which may have scrolled the page: boxes are relative to the viewport.
      const [box, keyboardBox, tomeBox] = await Promise.all([
        tip.boundingBox(),
        weapon('main-hand').boundingBox(),
        weapon('off-hand').boundingBox(),
      ]);
      expect(box && keyboardBox && tomeBox).toBeTruthy();
      expect(overlaps(box!, keyboardBox!), `the ${slot} tooltip over the keyboard`).toBe(false);
      expect(overlaps(box!, tomeBox!), `the ${slot} tooltip over the tome`).toBe(false);
    }
  });

  test('closes on a press outside without moving focus back or scrolling', async ({ page }) => {
    // Reduced motion turns smooth scrolling off, so a scroll the press caused has fully happened when scrollY is read.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 420 });
    const tip = await open(page, 'head');
    await page.keyboard.press('Tab');
    await expect(tip.getByRole('button', { name: 'Close', exact: true })).toBeFocused();

    // A link outside the sheet that records a click reaching it, and stays on the page.
    const link = page.getByRole('contentinfo').getByRole('link', { name: 'CV', exact: true });
    await link.evaluate((el) =>
      el.addEventListener('click', (event) => {
        event.preventDefault();
        if (event.target instanceof Node && el.contains(event.target)) el.setAttribute('data-clicked', '');
      }),
    );
    await link.scrollIntoViewIfNeeded();
    await expect(slotButton(page, 'head')).not.toBeInViewport();
    const scrollY = await page.evaluate(() => window.scrollY);
    const box = await link.boundingBox();
    expect(box).not.toBeNull();

    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await expect(tooltip(page)).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
    await expect(link).toHaveAttribute('data-clicked', '');
  });

  test('closes a hover’s tooltip when the mouse leaves after the window narrows', async ({ page }) => {
    await slotButton(page, 'neck').hover();
    await expect(tooltip(page)).toHaveAttribute('id', 'tip-neck');

    await page.setViewportSize({ width: 800, height: 800 });
    await page.mouse.move(1, 1, { steps: 5 });
    await expect(tooltip(page)).toHaveCount(0);
  });

  test('shows one tooltip at a time', async ({ page }) => {
    await open(page, 'main-hand');
    await slotButton(page, 'head').click();
    await expect(tooltip(page)).toHaveCount(1);
    await expect(tooltip(page)).toHaveAttribute('id', 'tip-head');
  });

  test('closes a pinned tooltip when focus leaves it', async ({ page }) => {
    const tip = await open(page, 'main-hand');
    await tip.locator('.flavor').click();
    await expect(tip).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(tip.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(tooltip(page)).toHaveCount(0);
  });

  test('gives the wedding ring its bonus, its passive and its level', async ({ page }) => {
    const tip = await open(page, 'ring-1');
    await expect(tip).toContainText('Soulbound. Unique-Equipped.');
    await expect(tip).toContainText('Wedding ring');
    await expect(tip.locator('.item-stat')).toHaveText([
      '+77 to all attributes',
      'Passive: permanent positive morale',
    ]);
    await expect(tip).toContainText('Item level 777');
  });

  test('shows the level of an uncommon item too', async ({ page }) => {
    await expect(await open(page, 'chest')).toContainText('Item level 416');
  });

  test('shows what a trinket does on use, in green after its stats', async ({ page }) => {
    const tip = await open(page, 'trinket-1');
    await expect(tip.locator('.item-stat')).toHaveText([
      '+20 AI Workflow',
      '+15 Quality',
      'Use: turns your question into its own answer. (1 min cooldown)',
    ]);
    const colors = await tip.locator('.item-stat').evaluateAll((all) => all.map((el) => getComputedStyle(el).color));
    expect(new Set(colors)).toEqual(new Set(['rgb(63, 208, 107)']));
  });

  test('sets the flavor upright in gold, in quotation marks', async ({ page }) => {
    const tip = await open(page, 'ring-1');
    const flavor = tip.locator('.flavor');
    await expect(flavor).toHaveText(`“${ring.flavor}”`);
    expect(await flavor.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).fontStyle])).toEqual([
      'rgb(217, 180, 90)',
      'normal',
    ]);
  });

  test('opens on hover', async ({ page }) => {
    await slotButton(page, 'head').hover();
    await expect(tooltip(page)).toBeVisible();
    await expect(tooltip(page)).toHaveAttribute('id', 'tip-head');
    // Hover only previews: nothing is pinned, so there is nothing to close.
    await expect(tooltip(page).getByRole('button', { name: 'Close' })).toHaveCount(0);

    await page.mouse.move(1, 1, { steps: 5 });
    await expect(tooltip(page)).toHaveCount(0);
  });

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test.describe(`with prefers-reduced-motion: ${reducedMotion}`, () => {
      test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion }));

      test('opens a hovered card beside the cursor, before its first paint', async ({ page }) => {
        // Where each card is as soon as the page's own scripts have added it, before the browser can draw it.
        const added = await page.locator('.item-sheet').evaluateHandle((sheet) => {
          const boxes: DOMRect[] = [];
          new MutationObserver((records) => {
            for (const node of records.flatMap(({ addedNodes }) => [...addedNodes])) {
              if (node instanceof HTMLElement && node.matches('.tooltip')) boxes.push(node.getBoundingClientRect());
            }
          }).observe(sheet, { childList: true, subtree: true });
          return boxes;
        });

        const at = await pointAt(page, 'head', 0.4);
        const tip = tooltip(page);
        const style = await tip.evaluate((el) => {
          const { position, pointerEvents } = getComputedStyle(el);
          return { position, pointerEvents, animations: el.getAnimations().length };
        });
        expect(style).toEqual({ position: 'fixed', pointerEvents: 'none', animations: 0 });
        await expect(tip).not.toHaveAttribute('data-pinned');
        await expect(tip.getByRole('button', { name: 'Close' })).toHaveCount(0);

        const box = (await tip.boundingBox())!;
        expectBelowRight(box, at);
        const first = await added.evaluate((boxes) => boxes.map(({ x, y, width, height }) => ({ x, y, width, height })));
        expect(first).toEqual([box]);
      });

      test('moves a hovered card with the cursor, on a scrolled page too', async ({ page }) => {
        // Scrolled, so a card placed against an ancestor instead of the window would show.
        await scrollDown(page);
        await pointAt(page, 'neck');
        const tip = tooltip(page);
        const card = (await tip.elementHandle())!;
        for (const [across, down] of [
          [0.1, 0.2],
          [0.9, 0.3],
          [0.6, 0.8],
          [0.2, 0.7],
        ] as const) {
          const at = await pointIn(page, 'neck', across, down);
          await page.mouse.move(at.x, at.y, { steps: 6 });
          await twoFrames(page);
          expectBelowRight((await tip.boundingBox())!, at);
          expect(await card.evaluate((el) => el.isConnected && el.getAnimations().length === 0), 'the same card').toBe(true);
          await expect(slotButton(page, 'neck')).toHaveAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  test('keeps a move that comes before a hovered card is on the page', async ({ page }) => {
    await scrollDown(page);
    const [from, to] = [await pointIn(page, 'neck', 0.1), await pointIn(page, 'neck', 0.8)];
    // In one task, which leaves React no time to render the card in between, as on a busy computer.
    await slotButton(page, 'neck').evaluate(
      (button, [enter, move]) => {
        const send = (type: string, { x, y }: Point) =>
          button.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', clientX: x, clientY: y }));
        send('pointerover', enter!);
        send('pointermove', move!);
      },
      [from, to],
    );
    await expect(tooltip(page)).toHaveAttribute('id', 'tip-neck');
    expectBelowRight((await tooltip(page).boundingBox())!, to);
  });

  test('stands a hovered card on the cursor’s left where the right has no room', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
    const at = await pointAt(page, 'hands', 0.95);
    const box = (await tooltip(page).boundingBox())!;
    expect(Math.abs(at.x - NEAR - (box.x + box.width))).toBeLessThanOrEqual(0.5);
    expect(inside(box, { x: 0, y: 0, width: 1000, height: 800 })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1000);
  });

  test('stands a hovered card above the cursor near the window’s foot', async ({ page }) => {
    const slot = page.locator('.item-sheet .slot[data-slot="wrist"]');
    await slot.evaluate((el) => scrollBy({ top: el.getBoundingClientRect().bottom - 760, behavior: 'instant' }));
    const at = await pointAt(page, 'wrist');
    expect(at.y).toBeGreaterThan(650);
    const box = (await tooltip(page).boundingBox())!;
    expect(Math.abs(at.y - NEAR - (box.y + box.height))).toBeLessThanOrEqual(0.5);
    expect(besidePoint(box, at)).toBe(true);
  });

  test('pins a hovered card beside its slot on a click', async ({ page }) => {
    const started = await page.evaluateHandle(() => {
      const names: string[] = [];
      document.addEventListener('animationstart', (event) => names.push(event.animationName));
      return names;
    });
    await scrollDown(page);
    const at = await pointAt(page, 'neck', 0.4);
    const tip = tooltip(page);
    const card = (await tip.elementHandle())!;
    await page.mouse.click(at.x, at.y);
    await expect(tip).toHaveAttribute('data-pinned', '');
    await expect(tip.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
    // The hover plays nothing; the pin plays the card's entrance, on the same element.
    await expect.poll(() => started.evaluate((names) => names)).toEqual(['tooltip-in']);
    expect(await card.evaluate((el) => el.isConnected)).toBe(true);
    expect(
      await tip.evaluate((el: HTMLElement) => {
        const { position, pointerEvents } = getComputedStyle(el);
        return { position, pointerEvents, written: ['--at-x', '--at-y'].map((name) => el.style.getPropertyValue(name)) };
      }),
    ).toEqual({ position: 'absolute', pointerEvents: 'auto', written: ['', ''] });

    await settled(tip);
    const [slotBox, box] = [
      (await page.locator('.item-sheet .slot[data-slot="neck"]').boundingBox())!,
      (await tip.boundingBox())!,
    ];
    expect(Math.abs(box.x - (slotBox.x + slotBox.width + 8)), 'its gap from the slot').toBeLessThanOrEqual(0.5);
    expect(Math.abs(box.y - slotBox.y), 'level with the slot').toBeLessThanOrEqual(0.5);

    const to = await pointIn(page, 'neck', 0.8, 0.8);
    await page.mouse.move(to.x, to.y, { steps: 4 });
    await twoFrames(page);
    expect(await tip.boundingBox(), 'after a move over its slot').toEqual(box);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
    await twoFrames(page);
    await expect(tip, 'with the mouse on it').toHaveAttribute('id', 'tip-neck');
  });

  test('closes a hovered card when the mouse leaves the window', async ({ page }) => {
    await pointAt(page, 'head');
    // What a browser sends then: the pointer goes out, to nothing on the page.
    await slotButton(page, 'head').dispatchEvent('pointerout', { pointerType: 'mouse', relatedTarget: null });
    await expect(tooltip(page)).toHaveCount(0);
  });

  test('shows the next item’s card when the mouse runs down a column', async ({ page }) => {
    await scrollDown(page);
    await pointAt(page, 'head');
    const at = await pointIn(page, 'neck');
    await page.mouse.move(at.x, at.y, { steps: 12 });
    await expect(tooltip(page)).toHaveAttribute('id', 'tip-neck');
    await twoFrames(page);
    await expect(tooltip(page)).toHaveCount(1);
    expectBelowRight((await tooltip(page).boundingBox())!, at);
  });

  test('keeps a hovered card by a still mouse while the page scrolls, until its slot has gone', async ({ page }) => {
    // Without the page's smooth scroll.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const at = await pointAt(page, 'head');
    const box = await tooltip(page).boundingBox();
    await page.mouse.wheel(0, 10);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(10);
    await twoFrames(page);
    await expect(tooltip(page)).toHaveAttribute('id', 'tip-head');
    expect(await tooltip(page).boundingBox()).toEqual(box);

    await page.mouse.wheel(0, 5000);
    await expect(page.getByRole('contentinfo')).toBeInViewport();
    // Closed, or the card of whichever item is under the mouse now.
    await expect
      .poll(() =>
        page.evaluate(({ x, y }) => {
          const card = document.querySelector('.item-sheet .tooltip');
          if (card === null) return true;
          return card.id !== 'tip-head' && card.closest('.slot')!.contains(document.elementFromPoint(x, y));
        }, at),
      )
      .toBe(true);
  });

  test('places a hovered card again when the window gets shorter', async ({ page }) => {
    const at = await pointAt(page, 'head');
    expectBelowRight((await tooltip(page).boundingBox())!, at);
    await page.setViewportSize({ width: 1280, height: 600 });
    await expect
      .poll(async () => {
        const box = (await tooltip(page).boundingBox())!;
        return inside(box, { x: 0, y: 0, width: 1280, height: 600 }) && besidePoint(box, at);
      })
      .toBe(true);
    await expect(tooltip(page)).toHaveAttribute('id', 'tip-head');
  });

  // A laptop's window under its browser's bars, and a window no taller than two cards. At each step down the page, every
  // slot wholly in the window shows its card there whole, to the cursor's side, so its name and its last line can both be
  // read; the page neither scrolls nor grows.
  for (const { width, height } of [
    { width: 1366, height: 600 },
    { width: 900, height: 500 },
  ]) {
    test(`keeps a hovered card whole in a ${width} by ${height} window`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height });
      const end = await page.locator('.item-sheet').evaluate((el) => el.getBoundingClientRect().bottom + scrollY);
      const extent = () =>
        page.evaluate(() => {
          const { scrollWidth, scrollHeight } = document.documentElement;
          return { scrollY, scrollWidth, scrollHeight };
        });
      const seen = new Set<string>();
      for (let y = 0; y < end; y += Math.round(height / 3)) {
        await page.mouse.move(1, 1);
        await expect(tooltip(page)).toHaveCount(0);
        await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
        const before = await extent();
        for (const { id } of SLOTS) {
          const slot = (await page.locator(`.item-sheet .slot[data-slot="${id}"]`).boundingBox())!;
          if (slot.y < 0 || slot.y + slot.height > height) continue;
          const name = `${id} at ${y}px`;
          const at = await pointAt(page, id);
          const box = (await tooltip(page).boundingBox())!;
          expect(inside(box, { x: 0, y: 0, width, height }), `${name}: whole`).toBe(true);
          expect(besidePoint(box, at), `${name}: beside the cursor`).toBe(true);
          expect(await extent(), `${name}: the page`).toEqual(before);
          seen.add(id);
        }
      }
      expect(seen.size).toBe(fantasy.gear.length);
    });
  }

  test('hangs the upper four cards of each side from their slot’s top and stands the lower four on its foot', async ({
    page,
  }) => {
    for (const area of ['left', 'right']) {
      const slots = SLOTS.filter((slot) => slot.area === area);
      expect(slots).toHaveLength(8);
      for (const [index, { id }] of slots.entries()) {
        // The style, not the box: near the window's edge a card slides along its slot.
        const at = await (await open(page, id)).evaluate((el) => {
          const { top, bottom } = getComputedStyle(el);
          return { top, bottom };
        });
        expect(index < 4 ? at.top : at.bottom, `${id}, ${index + 1} on the ${area}`).toBe('0px');
        await page.keyboard.press('Escape');
      }
    }
  });

  test('stands the slots two to a row on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const tops = await page
      .locator('.item-sheet .slot')
      .evaluateAll((all) => all.map((el) => [el.getAttribute('data-slot'), Math.round(el.getBoundingClientRect().top)] as const));
    const rows = new Map<number, (string | null)[]>();
    for (const [id, top] of tops) rows.set(top, [...(rows.get(top) ?? []), id]);
    expect([...rows.values()]).toEqual([
      ['head', 'neck'],
      ['shoulders', 'back'],
      ['chest', 'shirt'],
      ['tabard', 'wrist'],
      ['hands', 'waist'],
      ['legs', 'feet'],
      ['ring-1', 'ring-2'],
      ['trinket-1', 'trinket-2'],
      ['main-hand', 'off-hand'],
    ]);
  });

  test('opens a weapon’s card downward where the window has no room above it', async ({ page }) => {
    const slot = page.locator('.item-sheet .slot[data-slot="main-hand"]');
    await slot.evaluate((el) => scrollBy({ top: el.getBoundingClientRect().top - 40, behavior: 'instant' }));
    await slotButton(page, 'main-hand').evaluate((el: HTMLElement) => el.focus({ preventScroll: true }));
    await page.keyboard.press('Enter');
    const tip = tooltip(page);
    await expect(tip).toBeVisible();
    await settled(tip);
    await expect(tip).toHaveAttribute('data-side', 'below');
    const [slotBox, box] = await Promise.all([slot.boundingBox(), tip.boundingBox()]);
    expect(box!.y).toBeGreaterThanOrEqual(slotBox!.y + slotBox!.height);
    expect(box!.y + box!.height).toBeLessThanOrEqual(800);
  });

  test('keeps an open card in the window when the window gets shorter', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // A slot whose card hangs down from its top edge.
    const button = slotButton(page, 'shoulders');
    await button.evaluate((el) => scrollBy({ top: el.getBoundingClientRect().top - 330, behavior: 'instant' }));
    await button.focus();
    await page.keyboard.press('Enter');
    const tip = tooltip(page);
    await expect(tip).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 500 });
    await expect.poll(async () => inside((await tip.boundingBox())!, { x: 0, y: 0, width: 1280, height: 500 })).toBe(true);
  });

  test('never scrolls the page for a panel at the foot of a narrow window', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    // A weapon, whose card never slides: placed like a card beside its slot, its panel would scroll the page.
    const button = slotButton(page, 'main-hand');
    await button.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const before = await page.evaluate(() => scrollY);
    await button.click();
    await settled(tooltip(page));
    await twoFrames(page);
    expect(await page.evaluate(() => scrollY)).toBe(before);
  });

  test('brings a pinned card wholly into a short window, wherever its slot is', async ({ page }) => {
    test.slow();
    // Without the page's smooth scroll, so each card is where it stays when it is measured.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1024, height: 500 });
    for (const { slot } of fantasy.gear) {
      for (const block of ['start', 'end'] as const) {
        const name = `${slot}, its slot at the window's ${block}`;
        const button = slotButton(page, slot);
        await button.evaluate((el, block) => el.scrollIntoView({ block, behavior: 'instant' }), block);
        await button.evaluate((el: HTMLElement) => el.focus({ preventScroll: true }));
        await page.keyboard.press('Enter');
        const tip = tooltip(page);
        await expect(tip, name).toHaveAttribute('id', `tip-${slot}`);
        await settled(tip);
        await expect
          .poll(async () => inside((await tip.boundingBox())!, { x: 0, y: 0, width: 1024, height: 500 }), { message: name })
          .toBe(true);
        // Beside its slot, over no other; a weapon's card, above or below its slot, not over that one either.
        const box = (await tip.boundingBox())!;
        const weapon = SLOTS.some(({ id, area }) => id === slot && area === 'weapons');
        for (const { id } of SLOTS) {
          if (id === slot && !weapon) continue;
          const other = (await page.locator(`.item-sheet .slot[data-slot="${id}"]`).boundingBox())!;
          expect(overlaps(box, other), `${name}: over ${id}`).toBe(false);
        }
        await page.keyboard.press('Escape');
        await expect(tooltip(page), name).toHaveCount(0);
      }
    }
  });

  test('opens on hover only where there is room', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 800 });
    const button = slotButton(page, 'head');
    await button.hover();
    await twoFrames(page);
    await expect(tooltip(page)).toHaveCount(0);

    await button.click();
    const close = tooltip(page).getByRole('button', { name: 'Close', exact: true });
    await expect(close).toBeVisible();
    await close.click();
    await expect(tooltip(page)).toHaveCount(0);
    // Focus was in the tooltip, so it goes back to the item.
    await expect(button).toBeFocused();
  });

  test('turns motion off for a reduced-motion visitor', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const tip = await open(page, 'main-hand');
    expect(
      await tip.evaluate((el) => [getComputedStyle(el).transitionDuration, getComputedStyle(el).animationDuration]),
    ).toEqual(['0s', '0s']);
  });

  test('has no accessibility violations with a tooltip open', async ({ page }) => {
    await open(page, 'main-hand');
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await settled(tooltip(page));
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(results.violations, `at ${width}px`).toEqual([]);
    }
  });

  test('has no accessibility violations with a hovered card open', async ({ page }) => {
    await pointAt(page, 'head');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
    await expect(tooltip(page)).toHaveAttribute('id', 'tip-head');
  });

  test.describe('on a phone', () => {
    test.use({ hasTouch: true, viewport: { width: 320, height: 640 } });

    test('opens as a bottom sheet on a phone', async ({ page }) => {
      await slotButton(page, 'head').tap();
      const tip = tooltip(page);
      await expect(tip).toBeVisible();
      await settled(tip);
      expect(await tip.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
      const box = await tip.boundingBox();
      expect(box).not.toBeNull();
      expect(Math.abs(box!.y + box!.height - 640)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

      await tip.getByRole('button', { name: 'Close', exact: true }).tap();
      await expect(tooltip(page)).toHaveCount(0);
    });
  });
});

test.describe('the character model', () => {
  const photo = (page: Page) =>
    page.locator('.sheet-model').getByRole('img', { name: `${cv.identity.name}, standing`, exact: true });
  const loaded = (image: Locator) => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);

  test('shows the character model with its transmog label', async ({ page }) => {
    await page.goto('/fantasy');
    await expect.poll(() => loaded(photo(page))).toBe(true);
    await expect(page.locator('.sheet-model').getByText('Appearance: interview transmog', { exact: true })).toBeVisible();
  });

  test('stands him on the sheet without his background, his lower edge faded out', async ({ page }) => {
    await page.goto('/fantasy');
    await expect.poll(() => loaded(photo(page))).toBe(true);
    const alpha = await photo(page).evaluate((img: HTMLImageElement) => {
      const canvas = document.createElement('canvas');
      const { naturalWidth: width, naturalHeight: height } = img;
      Object.assign(canvas, { width, height });
      const context = canvas.getContext('2d')!;
      context.drawImage(img, 0, 0);
      /** The strongest alpha, 0 to 255, in a rectangle of the picture. */
      const strongest = (x: number, y: number, w: number, h: number) =>
        Math.max(...context.getImageData(x, y, w, h).data.filter((_, index) => index % 4 === 3));
      return {
        topLeft: strongest(0, 0, 8, 8),
        topRight: strongest(width - 8, 0, 8, 8),
        lowerEdge: strongest(0, height - 1, width, 1),
        middle: strongest(width / 2, height / 2, 1, 1),
      };
    });
    expect(alpha.middle).toBe(255);
    expect(alpha.topLeft).toBe(0);
    expect(alpha.topRight).toBe(0);
    // The last row is all but clear: a lossy picture may leave a trace there.
    expect(alpha.lowerEdge).toBeLessThan(16);
  });

  for (const [path, width] of [
    ['/fantasy', 320],
    ['/fantasy', 600],
    ['/fantasy', 1280],
    ['/fantasy/mounts', 1280],
  ] as const) {
    test(`shows no box behind the middle of ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(path);
      const middle = page.locator('.sheet-model');
      await expect(middle).toBeVisible();
      await page.addStyleTag({ content: '.sheet-model > * { visibility: hidden }' });
      await middle.scrollIntoViewIfNeeded();
      const box = (await middle.boundingBox())!;
      // Two pixels more on each side, then two of the box's own: where it starts between two pixels, the browser may
      // leave the first one unpainted.
      const [x, y] = [Math.floor(box.x) - 2, Math.floor(box.y) - 2];
      const clip = { x, y, width: Math.ceil(box.x + box.width) + 2 - x, height: Math.ceil(box.y + box.height) + 2 - y };
      const shot = (await page.screenshot({ clip })).toString('base64');
      const panel = await page.locator('.panel').first().evaluate((el) => getComputedStyle(el).backgroundColor);
      const [red, green, blue] = panel.match(/\d+/g)!.map(Number);
      const colors = await page.evaluate(async (png) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [image.width, image.height];
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, image.width, image.height);
        const found = new Map<string, number[]>();
        for (let row = 0; row < image.height; row++) {
          for (let column = 0; column < image.width; column++) {
            const depth = Math.min(row, column, image.height - 1 - row, image.width - 1 - column);
            const at = (row * image.width + column) * 4;
            const color = [data[at]!, data[at + 1]!, data[at + 2]!];
            if (depth < 4) found.set(color.join(), color);
          }
        }
        return [...found.values()];
      }, shot);
      // One level of slack, for the light's faint edge and for a browser that dithers it: the shade this test was written
      // against was up to four levels off the panel's.
      const off = colors.map(([r, g, b]) => Math.max(Math.abs(r! - red!), Math.abs(g! - green!), Math.abs(b! - blue!)));
      expect(Math.max(...off)).toBeLessThanOrEqual(1);
    });
  }

  test('lights him from behind in one shape, from a large phone to a desktop', async ({ page }) => {
    await page.goto('/fantasy');
    await page.addStyleTag({ content: '.character-model { visibility: hidden }' });

    /** How wide the light is at its middle, 36% down the model's box: the pixels brighter than the unlit edge. */
    const light = async (width: number) => {
      await page.setViewportSize({ width, height: 800 });
      const shot = (await page.locator('.sheet-model').screenshot()).toString('base64');
      return page.evaluate(async (png) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [image.width, image.height];
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        const row = context.getImageData(0, Math.round(image.height * 0.36), image.width, 1).data;
        const red = Array.from({ length: image.width }, (_, x) => row[x * 4]!);
        // A few levels of slack: a browser may dither a gradient.
        const lit = red.filter((level) => level > red[4]! + 2).length;
        return { lit, shape: lit / image.height };
      }, shot);
    };

    const desktop = await light(1280);
    expect(desktop.lit).toBeGreaterThan(250);
    for (const width of [480, 540, 599, 600, 768, 899]) {
      const narrower = await light(width);
      expect.soft(narrower.lit, `the light's width at ${width}px`).toBeLessThanOrEqual(192);
      expect.soft(narrower.shape, `the light's width to the box's height at ${width}px`).toBeCloseTo(desktop.shape, 1);
    }
  });

  for (const width of [320, 1280]) {
    test(`keeps the photo's place while it loads at ${width}px`, async ({ page }) => {
      let release = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      await page.route(
        (url) => url.href.includes('character.png'),
        async (route) => {
          await held;
          await route.continue();
        },
      );
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/fantasy', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      expect(await loaded(photo(page))).toBe(false);
      const before = await page.locator('.item-sheet').boundingBox();
      release();
      await expect.poll(() => loaded(photo(page))).toBe(true);
      expect(await page.locator('.item-sheet').boundingBox()).toEqual(before);
    });
  }

  // `sizes` repeats widths from fantasy.css. An image picked from a srcset by width reports the width `sizes` gave it as
  // its natural one, so the two drifting apart shows here.
  test('asks for the width the page gives the photo', async ({ page }) => {
    for (const width of [320, 600, 900, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/fantasy');
      await expect.poll(() => loaded(photo(page))).toBe(true);
      const { asked, given } = await photo(page).evaluate((img: HTMLImageElement) => ({
        asked: img.naturalWidth,
        given: img.getBoundingClientRect().width,
      }));
      expect(Math.abs(asked - given), `at ${width}px`).toBeLessThanOrEqual(1);
    }
  });

  test.describe('on a double-density desktop', () => {
    test.use({ deviceScaleFactor: 2, viewport: { width: 1280, height: 800 } });

    test('has two pixels of the photo for each one the page shows, at a quality that keeps his skin', async ({ page }) => {
      await page.goto('/fantasy');
      await expect.poll(() => loaded(photo(page))).toBe(true);
      const { pixels, given, quality } = await photo(page).evaluate(async (img: HTMLImageElement) => ({
        // The file's own width: the image element reports it divided by the density `sizes` gave.
        pixels: (await createImageBitmap(await (await fetch(img.currentSrc)).blob())).width,
        given: img.getBoundingClientRect().width,
        // The dev server's address for a picture carries its settings.
        quality: Number(new URL(img.currentSrc).searchParams.get('q')),
      }));
      expect(quality).toBe(90);
      expect(pixels).toBeGreaterThanOrEqual(given * 2);
    });
  });

  test.describe('on a triple-density phone', () => {
    test.use({ deviceScaleFactor: 3, viewport: { width: 430, height: 900 } });

    test('is sharp without the desktop’s heavier file', async ({ page }) => {
      await page.goto('/fantasy');
      await expect.poll(() => loaded(photo(page))).toBe(true);
      const { asked, given } = await photo(page).evaluate((img: HTMLImageElement) => ({
        asked: Number(new URL(img.currentSrc).searchParams.get('w')),
        given: img.getBoundingClientRect().width,
      }));
      expect(asked).toBeGreaterThanOrEqual(given * 3);
      expect(asked).toBeLessThan(544);
    });
  });

  // Lighthouse can count every image that loads before the first paint toward the largest one (ADR 3). It leaves a
  // low-priority image out of half of that estimate, which keeps the page under its budget.
  test('asks for the photo eagerly and at a low priority', async ({ page }) => {
    await page.goto('/fantasy');
    await expect(photo(page)).toHaveAttribute('loading', 'eager');
    await expect(photo(page)).toHaveAttribute('fetchpriority', 'low');
  });
});

// Each slot, and the buff, frames a painted picture (site spec §7.5). The page sizes and clips it; the frame's border,
// ring and glow are the page's own.
test.describe('the painted icons', () => {
  const pictures = (page: Page) => page.locator('.item-sheet .slot-icon img');

  test('frames a picture in every slot, as decoration', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/fantasy');
    await expect(pictures(page)).toHaveCount(fantasy.gear.length);
    await expect(page.locator('.item-sheet svg')).toHaveCount(0);
    await expect.poll(() => loadedCount(pictures(page))).toBe(fantasy.gear.length);
    const asDecoration = { alt: '', hidden: true, loading: null, priority: 'low', decoding: 'async', clipped: true };
    for (const { box, inside: frame, ...facts } of await pictureFacts(pictures(page))) {
      expect(facts).toEqual({ ...asDecoration, widths: [44, 88, 132] });
      expect(frame.slice(2)).toEqual([44, 44]);
      expect(box).toEqual(frame);
    }

    const buff = page.locator('.buff-icon img');
    await expect.poll(() => loadedCount(buff)).toBe(1);
    const [{ box, inside: frame, ...facts }] = (await pictureFacts(buff)) as [Awaited<ReturnType<typeof pictureFacts>>[number]];
    expect(facts).toEqual({ ...asDecoration, widths: [30, 60, 90] });
    expect(frame.slice(2)).toEqual([30, 30]);
    expect(box).toEqual(frame);
  });

  for (const width of [320, 1280]) {
    test(`keeps every slot's place while its picture loads at ${width}px`, async ({ page }) => {
      let release = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      await page.route(isIcon, async (route) => {
        await held;
        await route.continue();
      });
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/fantasy', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      const boxes = async () => [
        await page.locator('.character-header').boundingBox(),
        await page.locator('.item-sheet').boundingBox(),
      ];
      expect(await loadedCount(pictures(page))).toBe(0);
      const before = await boxes();
      release();
      await expect.poll(() => loadedCount(pictures(page))).toBe(fantasy.gear.length);
      expect(await boxes()).toEqual(before);
    });
  }

  test('keeps its frames when a picture fails to load', async ({ page }) => {
    let failed = 0;
    await page.route(isIcon, (route) => {
      failed += 1;
      return route.abort();
    });
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/fantasy');
    // The gear's and the buff's.
    await expect.poll(() => failed).toBeGreaterThanOrEqual(fantasy.gear.length + 1);
    const frames = await page.locator('.item-sheet .slot-icon').evaluateAll((all) =>
      all.map((el) => [el.getBoundingClientRect().width, el.getBoundingClientRect().height]),
    );
    expect(frames).toEqual(fantasy.gear.map(() => [48, 48]));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('keeps the pictures in forced colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/fantasy');
    await expect.poll(() => loadedCount(pictures(page))).toBe(fantasy.gear.length);
    for (const picture of await pictures(page).all()) await expect(picture).toBeVisible();
  });
});

test.describe('the paper doll without its island', () => {
  /** Opens "Every item, as a list" and checks the stats of an item of each kind: two stats, and the ring's bonus. */
  async function expectGearListed(page: Page) {
    const list = page.locator('details.gear-list');
    await expect(list).not.toHaveAttribute('open');
    await expect(list.locator(':scope > ul')).toBeHidden();
    await list.getByText('Every item, as a list', { exact: true }).click();
    await expect(list.locator(':scope > ul > li')).toHaveCount(fantasy.gear.length);
    for (const [name, stats] of [
      ['Keyboard of Two Migrations', ['+42 Engineering', '+24 Performance']],
      ['Soulbound Band', ['+77 to all attributes', 'Passive: permanent positive morale']],
      [
        'Spectacles of the Long Session',
        ['+28 Engineering', '+20 Performance', 'Use: reveals hidden whitespace for 15 sec. (2 min cooldown)'],
      ],
    ] as const) {
      const entry = list.locator('li').filter({ has: page.getByText(name, { exact: true }) });
      await expect(entry.locator('.gear-list-stat')).toHaveText([...stats]);
      for (const stat of await entry.locator('.gear-list-stat').all()) await expect(stat).toBeVisible();
    }
    // The type too, unless it only repeats the slot: it is what says that the band is a wedding ring.
    for (const line of [
      'Soulbound Band, Legendary, Ring, Wedding ring',
      'Throne of Lumbar Support, Rare, Back, Chair',
      'Band of Vite, Epic, Ring',
      'Checkered Shirt of Design Patterns, Rare, Shirt',
      'Tabard of the Unclaimed Guild, Uncommon, Tabard',
    ]) {
      await expect(list.getByText(line, { exact: true })).toBeVisible();
    }
  }

  // WCAG 2.2's smallest target (2.5.8), without leaning on its exception for spacing.
  for (const path of ['/fantasy', '/fantasy/mounts']) {
    test(`gives the list's control a target of at least 24px on ${path}`, async ({ page }) => {
      await page.goto(path);
      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        const box = await page.locator('.gear-list summary').boundingBox();
        expect(box!.height, `at ${width}px`).toBeGreaterThanOrEqual(24);
        expect(box!.width, `at ${width}px`).toBeGreaterThanOrEqual(24);
      }
    });
  }

  test('lists every item’s facts when the island fails to load', async ({ page }) => {
    const aborted: string[] = [];
    await page.route('**/ItemSheet*', (route) => {
      aborted.push(route.request().url());
      return route.abort();
    });
    await page.goto('/fantasy');
    await expect.poll(() => aborted.length).toBeGreaterThan(0);
    await expect(page.locator('astro-island[ssr]')).toHaveCount(1);
    await expectGearListed(page);
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('lists every item’s facts without JavaScript', async ({ page }) => {
      await page.goto('/fantasy');
      const sheet = page.locator('.item-sheet');
      for (const item of fantasy.gear) await expect(sheet.getByText(item.name, { exact: true })).toBeVisible();
      await expectGearListed(page);
    });

    test('shows the slots’ pictures without JavaScript', async ({ page }) => {
      await page.goto('/fantasy');
      await expect.poll(() => loadedCount(page.locator('.item-sheet .slot-icon img'))).toBe(fantasy.gear.length);
    });
  });
});

test.describe('the island’s loading', () => {
  // `client:afterpaint` (after-paint.ts): React loads at the first idle moment after the name has painted, never
  // while a cold browser is still preparing that first frame (ADR 3). A render-blocking script that answers late holds
  // the first frame back while the main thread idles, as a cold browser's shader compiles do.
  const HOLD_MS = 1500;

  /** Opens `path` with its first paint held back. */
  async function openHeld(page: Page, path: string): Promise<void> {
    await page.route('**/__hold-first-paint.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, HOLD_MS));
      await route.fulfill({ contentType: 'text/javascript', body: '' });
    });
    await page.route(
      (url) => url.pathname === path,
      async (route) => {
        const response = await route.fetch();
        const html = await response.text();
        expect(html).toContain('<head>');
        const held = html.replace('<head>', '<head><script async blocking="render" src="/__hold-first-paint.js"></script>');
        await route.fulfill({ status: response.status(), contentType: 'text/html', body: held });
      },
    );
    await page.goto(path);
  }

  for (const path of ['/fantasy', '/fantasy/mounts']) {
    test(`waits for a late first contentful paint before loading the island on ${path}`, async ({ page }) => {
      await openHeld(page, path);
      await islandsReady(page);
      const timing = await page.evaluate(() => {
        const island = document.querySelector('astro-island');
        if (island === null) throw new Error('no island on the page');
        const start = (attribute: string) => {
          const url = new URL(island.getAttribute(attribute) ?? '', location.href).href;
          return performance.getEntriesByName(url)[0]?.startTime ?? null;
        };
        return {
          directive: island.getAttribute('client'),
          paint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
          scripts: [start('component-url'), start('renderer-url')],
        };
      });
      expect(timing.directive).toBe('afterpaint');
      expect(timing.paint).not.toBeNull();
      expect(timing.paint!, 'the first paint was held back').toBeGreaterThanOrEqual(HOLD_MS);
      for (const script of timing.scripts) {
        expect(script).not.toBeNull();
        expect(script!).toBeGreaterThanOrEqual(timing.paint!);
      }
    });
  }

  // The Guild invite panel's scripts wait for the same paint, on a tab with the island and on one without.
  for (const path of ['/fantasy', '/fantasy/raids']) {
    test(`waits for a late first contentful paint before loading the panel's scripts on ${path}`, async ({ page }) => {
      await openHeld(page, path);
      await inviteReady(page);
      const timing = await page.evaluate(() => ({
        paint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
        scripts: performance
          .getEntriesByType('resource')
          .map(({ name, startTime }) => ({ path: new URL(name).pathname, startTime }))
          .filter((entry) => /\/scripts\/(contact-form|guild-invite)\.ts$/.test(entry.path)),
      }));
      expect(timing.paint).not.toBeNull();
      expect(timing.paint!, 'the first paint was held back').toBeGreaterThanOrEqual(HOLD_MS);
      expect(timing.scripts.map((script) => script.path).sort()).toEqual([
        '/src/scripts/contact-form.ts',
        '/src/scripts/guild-invite.ts',
      ]);
      for (const script of timing.scripts) {
        expect(script.startTime, script.path).toBeGreaterThanOrEqual(timing.paint!);
      }
    });
  }
});

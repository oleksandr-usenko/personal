import { describe, expect, it } from 'vitest';
import { beside, EDGE, NEAR, opensBelow, scrollToShow, slide } from '../../src/components/fantasy/tip-place';

// How a tooltip card keeps inside the window (site spec §7.6). Spans are tops and bottoms in the window, in px.

const VIEW = 600;
/** A column of slots tall enough to never be the limit. */
const column = { top: -1000, bottom: 2000 };
/** A slot tall enough to never be the limit. */
const slot = { top: -1000, bottom: 2000 };

describe('sliding a card beside its slot', () => {
  it('leaves a card alone that is wholly in the window', () => {
    expect(slide({ top: EDGE, bottom: VIEW - EDGE }, slot, column, VIEW)).toBe(0);
  });

  it('moves a card up from under the window’s lower edge, and no further', () => {
    expect(slide({ top: 400, bottom: 700 }, slot, column, VIEW)).toBe(-(700 - (VIEW - EDGE)));
  });

  it('moves a card down from over the window’s upper edge, and no further', () => {
    expect(slide({ top: -90, bottom: 200 }, slot, column, VIEW)).toBe(90 + EDGE);
  });

  it('shows the top of a card taller than the window', () => {
    expect(slide({ top: 100, bottom: 900 }, slot, column, VIEW)).toBe(EDGE - 100);
    expect(slide({ top: -100, bottom: 700 }, slot, column, VIEW)).toBe(EDGE + 100);
  });

  it('never moves a card down past its own column, where the weapons are', () => {
    expect(slide({ top: -90, bottom: 200 }, slot, { top: -400, bottom: 230 }, VIEW)).toBe(30);
    expect(slide({ top: -90, bottom: 200 }, slot, { top: -400, bottom: 200 }, VIEW)).toBe(0);
    // A card taller than the window, too: what shows of its head is what the column leaves.
    expect(slide({ top: -300, bottom: 400 }, slot, { top: -400, bottom: 450 }, VIEW)).toBe(50);
  });

  it('never moves a card up past its own slot, so the two stay level', () => {
    // The slot's last visible pixels, then a slot out of the window: the card's foot stays level with its slot's head.
    expect(slide({ top: 597, bottom: 897 }, { top: 597, bottom: 690 }, column, VIEW)).toBe(597 + EDGE - 897);
    expect(slide({ top: 900, bottom: 1200 }, { top: 900, bottom: 990 }, column, VIEW)).toBe(900 + EDGE - 1200);
  });
});

describe('scrolling to a card the window still cuts', () => {
  it('stays where the whole card shows', () => {
    expect(scrollToShow({ top: EDGE, bottom: VIEW - EDGE }, VIEW)).toBe(0);
  });

  it('goes just far enough to show the end that is cut', () => {
    expect(scrollToShow({ top: -60, bottom: 240 }, VIEW)).toBe(-60 - EDGE);
    expect(scrollToShow({ top: 350, bottom: 650 }, VIEW)).toBe(50 + EDGE);
  });

  it('shows the head of a card taller than the window', () => {
    expect(scrollToShow({ top: 100, bottom: 900 }, VIEW)).toBe(100 - EDGE);
    expect(scrollToShow({ top: -100, bottom: 700 }, VIEW)).toBe(-100 - EDGE);
  });
});

describe('the side a weapon’s card opens on', () => {
  const card = 300;

  it('is above, wherever the card fits there', () => {
    expect(opensBelow({ top: card + EDGE, bottom: card + 100 }, card, VIEW)).toBe(false);
  });

  it('is below, once the card is cut above and there is more room under the slot', () => {
    expect(opensBelow({ top: 100, bottom: 200 }, card, VIEW)).toBe(true);
  });

  it('stays above when neither side fits the card and above has more room', () => {
    expect(opensBelow({ top: 290, bottom: 390 }, card, VIEW)).toBe(false);
  });
});

describe('a card beside the cursor', () => {
  const view = { width: 1280, height: 800 };
  const card = { width: 304, height: 280 };

  it('stands to the right of the cursor and below it', () => {
    expect(beside({ x: 400, y: 300 }, card, view)).toEqual({ x: 420, y: 320 });
  });

  it('stands on the cursor’s left once the right has no room', () => {
    // It ends exactly at the space a card keeps from the window's edge, then would be a pixel over it.
    expect(beside({ x: 948, y: 300 }, card, view).x).toBe(968);
    expect(beside({ x: 949, y: 300 }, card, view).x).toBe(625);
  });

  it('stands above the cursor near the window’s foot', () => {
    expect(beside({ x: 400, y: 700 }, card, view)).toEqual({ x: 420, y: 400 });
  });

  it('stays whole in a window with no room below the cursor or above it', () => {
    expect(beside({ x: 400, y: 250 }, card, { width: 1280, height: 500 })).toEqual({ x: 420, y: 500 - EDGE - 280 });
  });

  it('shows the head of a card taller than the window, and the start of a wider one', () => {
    expect(beside({ x: 400, y: 100 }, card, { width: 1280, height: 200 }).y).toBe(EDGE);
    expect(beside({ x: 100, y: 300 }, card, { width: 200, height: 800 }).x).toBe(EDGE);
  });

  it('stands on whole pixels, which keep its text sharp', () => {
    expect(beside({ x: 400.4, y: 300.6 }, card, view)).toEqual({ x: 420, y: 321 });
  });

  it('is whole in the window and clear of the cursor, wherever that is', () => {
    const tall = { width: 304, height: 330 };
    for (const window of [
      { width: 900, height: 500 },
      { width: 1366, height: 600 },
    ]) {
      for (let x = 0; x <= window.width; x += 10) {
        for (let y = 0; y <= window.height; y += 10) {
          const at = beside({ x, y }, tall, window);
          const name = `the cursor at ${x}, ${y} in ${window.width} by ${window.height}`;
          expect(Math.min(at.x, at.y), name).toBeGreaterThanOrEqual(EDGE);
          expect(at.x + tall.width, name).toBeLessThanOrEqual(window.width - EDGE);
          expect(at.y + tall.height, name).toBeLessThanOrEqual(window.height - EDGE);
          expect([x + NEAR, x - NEAR - tall.width], name).toContain(at.x);
        }
      }
    }
  });
});

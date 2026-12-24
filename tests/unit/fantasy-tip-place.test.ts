import { describe, expect, it } from 'vitest';
import { EDGE, opensBelow, scrollToShow, slide } from '../../src/components/fantasy/tip-place';

// How a tooltip card keeps inside the window (site spec §7.6). Spans are tops and bottoms in the window, in px.

const VIEW = 600;
/** A column of slots tall enough to never be the limit. */
const column = { top: -1000, bottom: 2000 };

describe('sliding a card beside its slot', () => {
  it('leaves a card alone that is wholly in the window', () => {
    expect(slide({ top: EDGE, bottom: VIEW - EDGE }, column, VIEW)).toBe(0);
  });

  it('moves a card up from under the window’s lower edge, and no further', () => {
    expect(slide({ top: 400, bottom: 700 }, column, VIEW)).toBe(-(700 - (VIEW - EDGE)));
  });

  it('moves a card down from over the window’s upper edge, and no further', () => {
    expect(slide({ top: -90, bottom: 200 }, column, VIEW)).toBe(90 + EDGE);
  });

  it('shows the top of a card taller than the window', () => {
    expect(slide({ top: 100, bottom: 900 }, column, VIEW)).toBe(EDGE - 100);
    expect(slide({ top: -100, bottom: 700 }, column, VIEW)).toBe(EDGE + 100);
  });

  it('never moves a card down past its own column, where the weapons are', () => {
    expect(slide({ top: -90, bottom: 200 }, { top: -400, bottom: 230 }, VIEW)).toBe(30);
    expect(slide({ top: -90, bottom: 200 }, { top: -400, bottom: 200 }, VIEW)).toBe(0);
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

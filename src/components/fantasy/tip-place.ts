/**
 * Where a tooltip card stands so that the window doesn't cut it (site spec §7.6). The stylesheet puts a pinned card
 * against its slot, which suits a tall window; `slide`, `opensBelow` and `scrollToShow` say how far to move it from
 * there. A hovered card stands beside the cursor, where `beside` puts it. Measured in px from the window's top left.
 */
export interface Span {
  top: number;
  bottom: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** The space a moved card keeps from the window's edge, and a weapon's from its slot at the usual text size. */
export const EDGE = 8;

/** From the cursor's point to a hovered card, across and down: enough to clear the hand cursor at its usual size. */
export const NEAR = 20;

/**
 * How far a side slot's card slides along its slot: up if the window cuts its foot, down if it cuts its head. A card
 * taller than the window shows its head. It never slides below its `column`, where the weapons are, nor up past the head
 * of its `slot`, so the two stay level; the page scrolls for the rest.
 */
export function slide(card: Span, slot: Span, column: Span, view: number): number {
  const top = Math.max(EDGE, Math.min(card.top, view - EDGE - (card.bottom - card.top)));
  const highest = Math.min(0, slot.top + EDGE - card.bottom);
  return Math.max(highest, Math.min(top - card.top, Math.max(0, column.bottom - card.bottom)));
}

/** Whether a weapon's card opens under its slot: only where the window cuts it above, and has more room below. */
export function opensBelow(slot: Span, cardHeight: number, view: number): boolean {
  return slot.top < cardHeight + EDGE && view - slot.bottom > slot.top;
}

/** How far the page scrolls to show the whole of a pinned card, or the head of one taller than the window. */
export function scrollToShow(card: Span, view: number): number {
  if (card.top < EDGE) return card.top - EDGE;
  return Math.max(0, Math.min(card.bottom - (view - EDGE), card.top - EDGE));
}

/** Where a card starts on one axis: past the cursor, else before it, else as near as the window's edge lets it. */
function clearOf(cursor: number, card: number, view: number): number {
  const past = cursor + NEAR;
  if (past + card <= view - EDGE) return past;
  const before = cursor - NEAR - card;
  return before >= EDGE ? before : Math.max(EDGE, view - EDGE - card);
}

/**
 * The top left corner of a hovered card in the window: right of the cursor and below it, on its left or above where the
 * window ends. A window with no room on either side shows the whole card, or the head of one taller than itself. In
 * whole px, since a zoomed browser reports fractions and a card between two pixels has blurred text.
 */
export function beside(cursor: Point, card: Size, view: Size): Point {
  return {
    x: Math.round(clearOf(cursor.x, card.width, view.width)),
    y: Math.round(clearOf(cursor.y, card.height, view.height)),
  };
}

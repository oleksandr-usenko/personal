/**
 * Where a tooltip card stands so that the window doesn't cut it (site spec §7.6). The stylesheet puts it against its
 * slot, which suits a tall window; these say how far to move it from there. Measured in px from the window's top edge.
 */
export interface Span {
  top: number;
  bottom: number;
}

/** The space a moved card keeps from the window's edge. */
export const EDGE = 8;

/**
 * How far a side slot's card slides along its slot: up if the window cuts its foot, down if it cuts its head. A card
 * taller than the window shows its head. It never slides below its `column`, where the weapons are.
 */
export function slide(card: Span, column: Span, view: number): number {
  const top = Math.max(EDGE, Math.min(card.top, view - EDGE - (card.bottom - card.top)));
  return Math.min(top - card.top, Math.max(0, column.bottom - card.bottom));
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

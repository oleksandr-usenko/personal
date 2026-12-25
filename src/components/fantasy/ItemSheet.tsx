import { useEffect, useLayoutEffect, useReducer, useRef, type Dispatch, type PointerEvent, type ReactNode } from 'react';
import type { Picture, SheetItem } from '../../lib/fantasy/sheet';
import { CLOSED, sheetReducer, type SheetAction } from './sheet-state';
import { beside, opensBelow, scrollToShow, slide, type Point, type Span } from './tip-place';

/**
 * The paper doll, and the site's only island (site spec §7.3, §7.6, §9). Each item is a real button that opens its
 * tooltip, a disclosure rendered right after it: hover shows it beside the cursor, which it follows, where there is a
 * mouse and room; a click, Enter, Space or a tap pins it beside the slot. Escape, a press outside the sheet, Close, or
 * focus leaving the item close it. Which one is open is `sheetReducer`'s state; where it stands is not state, but
 * written to the element. Each item stands in its area's column: in `doll` down both sides of the children (the
 * character model), the weapons under it; in `grid` down both sides of the children (a centrepiece) from 900 px, and in
 * one list, wrapping in rows, below. A companion pet shows its portrait in a ring, any other item its icon.
 */
interface Props {
  items: SheetItem[];
  layout: 'doll' | 'grid';
  children?: ReactNode;
}

/** The width at which a tooltip is a card, not a bottom sheet (`fantasy.css`). */
const CARD_QUERY = '(min-width: 56.25rem)';
/** Where hover shows a tooltip, beside the cursor: a mouse, and room for the card. */
const HOVER_QUERY = `(hover: hover) and ${CARD_QUERY}`;
const AREAS = ['left', 'right', 'weapons'] as const;

const tipId = (id: string) => `tip-${id}`;

/**
 * Closes the open tooltip from Escape or Close. Focus inside it goes back to its item's button, rather than to nowhere
 * with it, and the page stays where the visitor left it.
 */
function closeAndRefocus(id: string, dispatch: Dispatch<SheetAction>): void {
  const tip = document.getElementById(tipId(id));
  if (tip?.contains(document.activeElement)) {
    document.querySelector<HTMLButtonElement>(`button[aria-controls="${tipId(id)}"]`)?.focus({ preventScroll: true });
  }
  dispatch({ type: 'close' });
}

/** A card's top and bottom where the stylesheet puts it, without the slide or the entrance: both are in `translate`. */
function placed(tip: HTMLElement): Span {
  const { top, bottom } = tip.getBoundingClientRect();
  const moved = Number.parseFloat(getComputedStyle(tip).translate?.split(' ')[1] ?? '0');
  return { top: top - moved, bottom: bottom - moved };
}

/**
 * Keeps a pinned card in the window (`tip-place.ts`): a side slot's slides along it, a weapon's takes the side with room.
 * What the window still cuts scrolls into view when the card is pinned (`scroll`), not when the window's size changes.
 */
function keepInWindow(tip: HTMLElement, scroll: boolean): void {
  const slot = tip.closest<HTMLElement>('.slot');
  const column = tip.closest<HTMLElement>('[data-area]');
  if (!slot || !column || !window.matchMedia(CARD_QUERY).matches) return;
  const view = document.documentElement.clientHeight;
  let by = 0;
  if (column.dataset.area === 'weapons') {
    tip.dataset.side = opensBelow(slot.getBoundingClientRect(), tip.offsetHeight, view) ? 'below' : 'above';
  } else {
    by = slide(placed(tip), slot.getBoundingClientRect(), column.getBoundingClientRect(), view);
    tip.style.setProperty('--slide', `${by}px`);
  }
  if (!scroll) return;
  const { top, bottom } = placed(tip);
  const distance = scrollToShow({ top: top + by, bottom: bottom + by }, view);
  // A scroll of 0 would still stop one under way, such as the browser's own to a slot that just got the focus.
  if (distance !== 0) window.scrollBy({ top: distance });
}

/** Puts a hovered card beside the cursor, `at` a point of the window (`tip-place.ts`). */
function follow(tip: HTMLElement, at: Point): void {
  // Without a scrollbar, which `innerWidth` and `innerHeight` would count as room.
  const { clientWidth, clientHeight } = document.documentElement;
  const card = { width: tip.offsetWidth, height: tip.offsetHeight };
  const { x, y } = beside(at, card, { width: clientWidth, height: clientHeight });
  tip.style.setProperty('--at-x', `${x}px`);
  tip.style.setProperty('--at-y', `${y}px`);
}

/**
 * How each layout asks for its icons, whose frames are 3 and 4 rem with a border of 2 px (`fantasy.css`): the doll's at
 * once, but behind what the first paint needs, the grid's once they are near (ADR 3).
 */
const ICON_IMG = {
  doll: { width: 44, height: 44, sizes: 'calc(3rem - 4px)', fetchPriority: 'low' },
  grid: { width: 60, height: 60, sizes: 'calc(4rem - 4px)', loading: 'lazy' },
} as const;

/** An item's painted icon, filling its frame. */
const Icon = ({ icon, layout }: { icon: Picture; layout: Props['layout'] }) => (
  <img src={icon.src} srcSet={icon.srcset} {...ICON_IMG[layout]} alt="" decoding="async" />
);

const isMouse = (event: PointerEvent) => event.pointerType === 'mouse';
// Only opening needs the room: a tooltip a hover opened still closes when the mouse leaves after the window narrows.
const canHover = (event: PointerEvent) => isMouse(event) && window.matchMedia(HOVER_QUERY).matches;

export default function ItemSheet({ items, layout, children }: Props) {
  const [state, dispatch] = useReducer(sheetReducer, CLOSED);
  const sheet = useRef<HTMLDivElement>(null);
  /** The mouse's last point over a slot, and what to tell of a new one while a hovered card is open. */
  const pointer = useRef<Point>({ x: 0, y: 0 });
  const moved = useRef<(() => void) | null>(null);

  // While a tooltip is open, Escape anywhere and a press outside the sheet close it. The press leaves focus alone: it
  // goes where the press lands, and sending it back to the item would scroll the page away from what was pressed.
  const { open, pinned } = state;
  useEffect(() => {
    if (open === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAndRefocus(open, dispatch);
    };
    const onPress = (event: globalThis.PointerEvent) => {
      if (!(event.target instanceof Node && sheet.current?.contains(event.target))) dispatch({ type: 'close' });
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPress);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress);
    };
  }, [open]);

  // Places the card before the browser draws it, again when it is pinned, and when the window's size changes under it. A
  // hovered card also follows the mouse, at most once a frame, and closes once a scroll has taken its slot from under it.
  useLayoutEffect(() => {
    const tip = open === null ? null : document.getElementById(tipId(open));
    if (open === null || !tip) return;
    if (pinned) {
      keepInWindow(tip, true);
      const onResize = () => keepInWindow(tip, false);
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }
    const place = () => follow(tip, pointer.current);
    let frame = 0;
    moved.current = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        place();
      });
    };
    const onScroll = () => {
      const under = document.elementFromPoint(pointer.current.x, pointer.current.y);
      if (!tip.closest('.slot')?.contains(under)) dispatch({ type: 'leave', id: open });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      moved.current = null;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onScroll);
      // A click pins this same element, which then stands beside its slot.
      tip.style.removeProperty('--at-x');
      tip.style.removeProperty('--at-y');
    };
  }, [open, pinned]);

  const slot = (item: SheetItem) => {
    const expanded = open === item.id;
    // One hidden string names the button; the visible parts are hidden from the accessibility tree, since text split
    // across blocks would be read with stray spaces ("Keyboard of Two Migrations , Legendary").
    const name = [item.name, item.toneLabel, item.slot].filter(Boolean).join(', ');
    return (
      <div
        key={item.id}
        className="slot"
        data-slot={item.id}
        data-tone={item.tone}
        onPointerEnter={(event) => {
          if (!canHover(event)) return;
          pointer.current = { x: event.clientX, y: event.clientY };
          dispatch({ type: 'hover', id: item.id });
        }}
        onPointerMove={(event) => {
          // Never a dispatch: a move renders nothing. Stored here, not from the effect, since React renders a hover a
          // little later, and the mouse may stop before that.
          if (!isMouse(event)) return;
          pointer.current = { x: event.clientX, y: event.clientY };
          moved.current?.();
        }}
        onPointerLeave={(event) => isMouse(event) && dispatch({ type: 'leave', id: item.id })}
        onBlur={(event) => {
          // A null relatedTarget (the window lost focus, or a press on nothing focusable) is the outside press's call.
          const next = event.relatedTarget;
          if (next instanceof Node && !event.currentTarget.contains(next)) dispatch({ type: 'blur', id: item.id });
        }}
      >
        <button
          type="button"
          className="slot-button"
          aria-expanded={expanded}
          aria-controls={tipId(item.id)}
          onClick={() => dispatch({ type: 'toggle', id: item.id })}
        >
          {item.portrait ? (
            // A pet's portrait ring. Its picture says nothing the button's name doesn't, so it has no text of its own.
            <span className="portrait-ring" aria-hidden="true">
              <img
                src={item.portrait.src}
                srcSet={item.portrait.srcset}
                sizes="4rem"
                width={64}
                height={64}
                alt=""
                loading="lazy"
                decoding="async"
              />
            </span>
          ) : (
            <span className="slot-icon" aria-hidden="true">
              {item.icon && <Icon icon={item.icon} layout={layout} />}
            </span>
          )}
          <span className="slot-text" aria-hidden="true">
            <span className={`slot-name tone-${item.tone}`}>{item.name}</span>
            <span className="slot-label">{item.slot}</span>
          </span>
          <span className="visually-hidden">{name}</span>
        </button>
        {expanded && (
          <div
            id={tipId(item.id)}
            className="tooltip"
            data-pinned={pinned ? '' : undefined}
            role="group"
            aria-label={item.name}
            tabIndex={-1}
          >
            <p className={`tooltip-name tone-${item.tone}`}>{item.name}</p>
            {item.toneLabel && <p className={`tooltip-rarity tone-${item.tone}`}>{item.toneLabel}</p>}
            {item.itemLevel !== undefined && <p className="tooltip-level">{`Item level ${item.itemLevel}`}</p>}
            <p className="tooltip-kind">
              {/* A type that only repeats the slot is said once. */}
              <span>{item.slot}</span> {item.type && item.type !== item.slot && <span>{item.type}</span>}
            </p>
            {item.stats.map((stat) => (
              <p key={stat} className="item-stat">
                {stat}
              </p>
            ))}
            {item.flavor && <p className="flavor">{`“${item.flavor}”`}</p>}
            {item.real && <p className="real">{item.real}</p>}
            {pinned && (
              <button type="button" className="tooltip-close" onClick={() => closeAndRefocus(item.id, dispatch)}>
                Close
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="item-sheet" data-layout={layout} ref={sheet}>
      {children && <div className="sheet-model">{children}</div>}
      {AREAS.filter((area) => items.some((item) => item.area === area)).map((area) => (
        <div key={area} data-area={area}>
          {items.filter((item) => item.area === area).map(slot)}
        </div>
      ))}
    </div>
  );
}

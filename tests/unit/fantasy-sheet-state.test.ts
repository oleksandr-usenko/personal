import { describe, expect, it } from 'vitest';
import { CLOSED, sheetReducer, type SheetAction, type SheetState } from '../../src/components/fantasy/sheet-state';

// Which tooltip the paper doll shows (site spec §7.3, §7.6): one at a time, opened by hover or pinned by click, key or
// tap, closed by Escape, a press outside, focus leaving or its Close button.

/** The state after each action in turn, from `start`. */
const after = (start: SheetState, ...actions: SheetAction[]) => actions.reduce(sheetReducer, start);

const pinnedA: SheetState = { open: 'a', pinned: true };
const unpinnedA: SheetState = { open: 'a', pinned: false };

describe('the paper doll’s tooltip state', () => {
  it('opens on hover, unpinned', () => {
    expect(after(CLOSED, { type: 'hover', id: 'a' })).toEqual({ open: 'a', pinned: false });
  });

  it('closes on leave only what hover opened', () => {
    expect(after(CLOSED, { type: 'hover', id: 'a' }, { type: 'leave', id: 'a' })).toEqual(CLOSED);
    expect(after(unpinnedA, { type: 'leave', id: 'b' })).toEqual(unpinnedA);
    expect(after(CLOSED, { type: 'toggle', id: 'a' }, { type: 'leave', id: 'a' })).toEqual(pinnedA);
  });

  it('pins on toggle, and closes on a second', () => {
    expect(after(CLOSED, { type: 'toggle', id: 'a' })).toEqual({ open: 'a', pinned: true });
    expect(after(CLOSED, { type: 'toggle', id: 'a' }, { type: 'toggle', id: 'a' })).toEqual(CLOSED);
    expect(after(CLOSED, { type: 'hover', id: 'a' }, { type: 'toggle', id: 'a' })).toEqual(pinnedA);
  });

  it('keeps a pinned tooltip when the pointer passes another', () => {
    expect(after(pinnedA, { type: 'hover', id: 'b' })).toEqual(pinnedA);
    expect(after(pinnedA, { type: 'toggle', id: 'b' })).toEqual({ open: 'b', pinned: true });
    expect(after(unpinnedA, { type: 'hover', id: 'b' })).toEqual({ open: 'b', pinned: false });
  });

  it('closes on blur only the tooltip focus left', () => {
    expect(after(pinnedA, { type: 'blur', id: 'a' })).toEqual(CLOSED);
    expect(after(unpinnedA, { type: 'blur', id: 'a' })).toEqual(CLOSED);
    expect(after(pinnedA, { type: 'blur', id: 'b' })).toEqual(pinnedA);
  });

  it('closes', () => {
    for (const state of [CLOSED, pinnedA, unpinnedA]) expect(sheetReducer(state, { type: 'close' })).toEqual(CLOSED);
  });
});

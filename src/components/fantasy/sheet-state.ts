/**
 * Which tooltip the paper doll shows (site spec §7.3, §7.6). One at a time: hover opens one unpinned, unless another
 * is pinned; a click, Enter, Space or a tap pins it, or closes it when it is already pinned. Leaving closes only what
 * hover opened; focus leaving an item closes its tooltip, pinned or not; Escape, a press outside and Close close.
 */
export type SheetState = { open: string | null; pinned: boolean };

export type SheetAction =
  | { type: 'hover'; id: string }
  | { type: 'leave'; id: string }
  | { type: 'toggle'; id: string }
  | { type: 'blur'; id: string }
  | { type: 'close' };

export const CLOSED: SheetState = { open: null, pinned: false };

export function sheetReducer(state: SheetState, action: SheetAction): SheetState {
  switch (action.type) {
    case 'hover':
      return state.pinned || state.open === action.id ? state : { open: action.id, pinned: false };
    case 'leave':
      return state.open === action.id && !state.pinned ? CLOSED : state;
    case 'toggle':
      return state.open === action.id && state.pinned ? CLOSED : { open: action.id, pinned: true };
    case 'blur':
      return state.open === action.id ? CLOSED : state;
    case 'close':
      return CLOSED;
  }
}

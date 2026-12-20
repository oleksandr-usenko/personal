/**
 * The character sheet's tabs, in the bar's order. Each tab is its own static route, so a tab can be shared and works
 * without JavaScript (site spec §7.4). The labels are the spec's, verbatim.
 */
export const FANTASY_TABS = [{ id: 'character', label: 'Character', path: '/fantasy' }] as const;

export type TabId = (typeof FANTASY_TABS)[number]['id'];

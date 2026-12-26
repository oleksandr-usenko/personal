/**
 * How a page arrives (site spec §7.1): the golden haze between the two modes, a quick crossfade between two fantasy
 * tabs, nothing on any other navigation. The arriving page decides, in an inline script that asks where the visitor
 * came from and labels the browser's view transition or skips it; `haze.css` holds the animations. The page being left
 * runs the same script, and skips the transition first when it can tell that nothing will play. A fantasy page's copy
 * also holds the haze until the sheet has been drawn once.
 *
 * `cameFrom` and `arrivalFor` ship as their own source text (`revealScript`), so each is self-contained: it uses
 * nothing from outside its body but what a browser has.
 */
export type Arrival = 'into-fantasy' | 'into-formal' | 'fantasy-tab';

/** What a page knows, as it is revealed, about the navigation that brought it up. */
export interface NavigationFacts {
  /** The Navigation API's answer. Left out, not undefined, when the browser has none. */
  activation?: { from: { url: string | null } | null } | null;
  referrer: string;
  origin: string;
  /** The navigation timing entry's type: `navigate`, `reload`, `back_forward`. */
  navigationType?: string;
  /** False once this document has been revealed before: it came back from the back-forward cache. */
  firstReveal: boolean;
}

/**
 * The path on this site the visitor came from, or null when that isn't certain. Without the Navigation API only the
 * referrer tells, and it is stale after Back, a reload or a restore from the back-forward cache.
 */
export function cameFrom(facts: NavigationFacts): string | null {
  let url: string | null | undefined;
  if ('activation' in facts) url = facts.activation?.from?.url;
  else if (facts.firstReveal && facts.navigationType === 'navigate') url = facts.referrer;
  if (!url) return null;
  const { origin, pathname } = new URL(url);
  return origin === facts.origin ? pathname : null;
}

/**
 * What plays on arriving at the path `here` from the path `from`, or null for nothing. The haze plays between a home
 * page, in any language, and any fantasy page. Two home pages opt in to the transition as well, and between them nothing
 * plays; no other formal page opts in.
 */
export function arrivalFor(
  here: string,
  from: string | null,
  tabPaths: readonly string[],
  homePaths: readonly string[],
): Arrival | null {
  if (from === null) return null;
  const isFantasy = (path: string) => /^\/fantasy(\/|$)/.test(path);
  if (homePaths.includes(from) && isFantasy(here)) return 'into-fantasy';
  if (homePaths.includes(here) && isFantasy(from)) return 'into-formal';
  return tabPaths.includes(here) && tabPaths.includes(from) ? 'fantasy-tab' : null;
}

/**
 * What only a fantasy page's copy has. On a first arrival into fantasy it holds the haze at its start, by `data-hold` on
 * `<html>` (haze.css), until the sheet's first frame is on screen: a new browser needs about 0.4 s to compile what the
 * sheet and the haze are drawn with, and the haze would lose its first half to that. The browser reports the frame as
 * the first contentful paint; after 600 ms the haze plays without it. Back, Forward, a reload and a page restored from
 * the back-forward cache aren't held, nor is a browser that reports no paints. One corner is accepted: Back pressed
 * during the hold and then Forward, both within 600 ms of arriving, bring the page back still held, until the sheet's
 * paint is reported or that first arrival's timer fires, whichever comes first. The hold's listener comes after the one
 * that decides the arrival, and reads it off `<html>`.
 */
const HOLD = `addEventListener('pagereveal', () => {
  const { dataset } = document.documentElement;
  const fresh = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
  if (dataset.arrival !== 'into-fantasy' || !fresh || !PerformanceObserver.supportedEntryTypes.includes('paint')) return;
  const play = () => delete dataset.hold;
  dataset.hold = '';
  setTimeout(play, 600);
  new PerformanceObserver((list) => {
    if (list.getEntriesByName('first-contentful-paint').length) play();
  }).observe({ type: 'paint', buffered: true });
}, { once: true });
`;

/**
 * The inline script's source. It reads its facts at each `pagereveal`, and names `navigation` only behind `typeof`: a
 * browser without the Navigation API would throw. A skipped transition rejects `ready`, which left unhandled is logged
 * as a page error. The decision stays on `<html>` as `data-arrival`, for the tests.
 *
 * At `pageswap`, the page being left skips a transition that would play nothing. A next page that doesn't opt in has no
 * script to do it, and there the browser's own abort is logged as a page error. When the event doesn't say where the
 * visitor goes, the next page decides alone.
 *
 * With `hold` it is a fantasy page's copy. A home page's never holds, and ships without that code: its HTML has to fit a
 * first response (ADR 3).
 */
export function revealScript(
  tabPaths: readonly string[],
  homePaths: readonly string[],
  { hold = false } = {},
): string {
  return `{
const cameFrom = (${cameFrom});
const arrivalFor = (${arrivalFor});
const tabPaths = ${JSON.stringify(tabPaths)};
const homePaths = ${JSON.stringify(homePaths)};
const skip = (transition) => {
  transition.skipTransition();
  transition.ready.catch(() => {});
};
let first = true;
addEventListener('pagereveal', ({ viewTransition }) => {
  const from = cameFrom({
    ...(typeof navigation !== 'undefined' && 'activation' in navigation && { activation: navigation.activation }),
    referrer: document.referrer,
    origin: location.origin,
    navigationType: performance.getEntriesByType('navigation')[0]?.type,
    firstReveal: first,
  });
  first = false;
  const arrival = viewTransition && arrivalFor(location.pathname, from, tabPaths, homePaths);
  if (arrival) viewTransition.types.add(arrival);
  else if (viewTransition) skip(viewTransition);
  document.documentElement.dataset.arrival = arrival || 'none';
});
addEventListener('pageswap', ({ viewTransition, activation }) => {
  const next = activation?.entry?.url;
  if (!viewTransition || !next) return;
  if (!arrivalFor(new URL(next).pathname, location.pathname, tabPaths, homePaths)) skip(viewTransition);
});
${hold ? HOLD : ''}}`;
}

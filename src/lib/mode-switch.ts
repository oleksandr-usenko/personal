/**
 * How a page arrives (site spec §7.1): the golden haze between the two modes, a quick crossfade between two fantasy
 * tabs, nothing on any other navigation. The arriving page decides, in an inline script that asks where the visitor
 * came from and labels the browser's view transition or skips it; `haze.css` holds the animations. The page being left
 * runs the same script, and skips the transition first when it can tell that nothing will play.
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
 * What plays on arriving at the path `here` from the path `from`, or null for nothing. The haze plays between the home
 * page and any fantasy page: no other formal page opts in to the transition.
 */
export function arrivalFor(here: string, from: string | null, tabPaths: readonly string[]): Arrival | null {
  if (from === null) return null;
  const isFantasy = (path: string) => /^\/fantasy(\/|$)/.test(path);
  if (from === '/' && isFantasy(here)) return 'into-fantasy';
  if (here === '/' && isFantasy(from)) return 'into-formal';
  return tabPaths.includes(here) && tabPaths.includes(from) ? 'fantasy-tab' : null;
}

/**
 * The inline script's source. It reads its facts at each `pagereveal`, and names `navigation` only behind `typeof`: a
 * browser without the Navigation API would throw. A skipped transition rejects `ready`, which left unhandled is logged
 * as a page error. The decision stays on `<html>` as `data-arrival`, for the tests.
 *
 * At `pageswap`, the page being left skips a transition that would play nothing. A next page that doesn't opt in has no
 * script to do it, and there the browser's own abort is logged as a page error. When the event doesn't say where the
 * visitor goes, the next page decides alone.
 */
export function revealScript(tabPaths: readonly string[]): string {
  return `{
const cameFrom = (${cameFrom});
const arrivalFor = (${arrivalFor});
const tabPaths = ${JSON.stringify(tabPaths)};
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
  const arrival = viewTransition && arrivalFor(location.pathname, from, tabPaths);
  if (arrival) viewTransition.types.add(arrival);
  else if (viewTransition) skip(viewTransition);
  document.documentElement.dataset.arrival = arrival || 'none';
});
addEventListener('pageswap', ({ viewTransition, activation }) => {
  const next = activation?.entry?.url;
  if (viewTransition && next && !arrivalFor(new URL(next).pathname, location.pathname, tabPaths)) skip(viewTransition);
});
}`;
}

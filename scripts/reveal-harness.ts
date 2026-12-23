/**
 * Runs the inline script that decides how a page arrives (`mode-switch.ts`) outside a browser, for its unit test and
 * for `check-build.ts`, which runs the copy the build ships.
 */
import { createContext, runInContext } from 'node:vm';

/** The page the script runs on, and what its browser knows of the navigation. */
export interface RevealSetup {
  pathname: string;
  origin: string;
  referrer: string;
  navigationType?: string;
  /** Left out for a browser without the Navigation API, where naming `navigation` throws. */
  navigation?: { activation?: { from: { url: string | null } | null } | null };
  /** False for a browser whose performance observers report no paints. */
  reportsPaints?: boolean;
}

/** Whether a transition was skipped, and whether the `ready` that a skip rejects was handled. */
export interface Skips {
  skipped: number;
  readyCaught: number;
}

/** What one `pagereveal` did. */
export interface Reveal extends Skips {
  types: string[];
  arrival: string | undefined;
}

/** What `pageswap` says of the page the visitor goes to: null for another site, and its address can be unknown. */
export type Destination = { entry: { url: string | null } } | null;

/** The page the script runs on, from arriving to leaving. */
export interface RevealedPage {
  fire(withTransition: boolean): Reveal;
  leave(withTransition: boolean, to?: Destination): Skips;
  /** Whether the haze is held at its start (`data-hold` on `<html>`). */
  held(): boolean;
  /** The browser reports a paint to every observer of them. */
  paint(name?: 'first-paint' | 'first-contentful-paint'): void;
  /** Lets `ms` go by: every timer due by then fires. */
  pass(ms: number): void;
}

/** What the page can ask to hear of: an event, a paint. */
type Listener<T> = (event: T) => void;
type PaintList = { getEntriesByName(name: string): { name: string }[] };

/**
 * Runs `source` in a fresh context that holds only what the script may use of a browser. `fire` sends it one
 * `pagereveal`, with a view transition or without, and reports what that firing did. A second `fire` is the same
 * document revealed again, as when it is restored from the back-forward cache. `leave` sends it one `pageswap` toward
 * `to`, left out for a browser whose event has no `activation`. No timer runs and no paint is reported by itself: `pass`
 * and `paint` do that.
 */
export function runReveal(source: string, setup: RevealSetup): RevealedPage {
  const listeners: Record<string, { listener: Listener<object>; once: boolean }[]> = { pagereveal: [], pageswap: [] };
  const dataset: { arrival?: string; hold?: string } = {};
  const paintListeners: Listener<PaintList>[] = [];
  let timers: { due: number; run: () => void }[] = [];
  let now = 0;
  const context = createContext({
    addEventListener: (type: string, listener: Listener<object>, { once = false } = {}) => {
      listeners[type]?.push({ listener, once });
    },
    setTimeout: (run: () => void, ms: number) => timers.push({ due: now + ms, run }),
    PerformanceObserver: class {
      static supportedEntryTypes = setup.reportsPaints === false ? [] : ['paint'];
      listener: Listener<PaintList>;
      constructor(listener: Listener<PaintList>) {
        this.listener = listener;
      }
      observe({ type }: { type: string }) {
        if (type === 'paint') paintListeners.push(this.listener);
      }
    },
    document: { referrer: setup.referrer, documentElement: { dataset } },
    location: { origin: setup.origin, pathname: setup.pathname },
    performance: {
      getEntriesByType: (type: string) =>
        type === 'navigation' && setup.navigationType !== undefined ? [{ type: setup.navigationType }] : [],
    },
    // A fresh context has no URL of its own; every browser that fires `pagereveal` does.
    URL,
    ...(setup.navigation && { navigation: setup.navigation }),
  });
  runInContext(source, context);

  /** Sends one event with a fake transition, or none, and reports what the script did to it. */
  const send = (type: 'pagereveal' | 'pageswap', withTransition: boolean, detail: object = {}) => {
    const types = new Set<string>();
    let skipped = 0;
    let readyCaught = 0;
    const viewTransition = {
      types,
      skipTransition: () => {
        skipped++;
      },
      ready: {
        catch: () => {
          readyCaught++;
        },
      },
    };
    const event = { viewTransition: withTransition ? viewTransition : null, ...detail };
    const told = listeners[type]!;
    listeners[type] = told.filter(({ once }) => !once);
    for (const { listener } of told) listener(event);
    return { types: [...types], skipped, readyCaught };
  };

  return {
    fire: (withTransition) => ({ ...send('pagereveal', withTransition), arrival: dataset.arrival }),
    leave(withTransition, to) {
      const { skipped, readyCaught } = send('pageswap', withTransition, to === undefined ? {} : { activation: to });
      return { skipped, readyCaught };
    },
    held: () => 'hold' in dataset,
    paint(name = 'first-contentful-paint') {
      const list = { getEntriesByName: (wanted: string) => (wanted === name ? [{ name }] : []) };
      for (const listener of paintListeners) listener(list);
    },
    pass(ms) {
      now += ms;
      const due = timers.filter((timer) => timer.due <= now).sort((a, b) => a.due - b.due);
      timers = timers.filter((timer) => timer.due > now);
      for (const { run } of due) run();
    },
  };
}

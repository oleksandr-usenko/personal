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
}

/**
 * Runs `source` in a fresh context that holds only what the script may use of a browser. `fire` sends it one
 * `pagereveal`, with a view transition or without, and reports what that firing did. A second `fire` is the same
 * document revealed again, as when it is restored from the back-forward cache. `leave` sends it one `pageswap` toward
 * `to`, left out for a browser whose event has no `activation`.
 */
export function runReveal(source: string, setup: RevealSetup): RevealedPage {
  const listeners: Record<string, ((event: object) => void)[]> = { pagereveal: [], pageswap: [] };
  const dataset: { arrival?: string } = {};
  const context = createContext({
    addEventListener: (type: string, listener: (event: object) => void) => {
      listeners[type]?.push(listener);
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
    for (const listener of listeners[type]!) listener({ viewTransition: withTransition ? viewTransition : null, ...detail });
    return { types: [...types], skipped, readyCaught };
  };

  return {
    fire: (withTransition) => ({ ...send('pagereveal', withTransition), arrival: dataset.arrival }),
    leave(withTransition, to) {
      const { skipped, readyCaught } = send('pageswap', withTransition, to === undefined ? {} : { activation: to });
      return { skipped, readyCaught };
    },
  };
}

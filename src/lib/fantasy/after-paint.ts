import type { ClientDirective } from 'astro';

/**
 * `client:afterpaint`, the sheet's hydration: like `client:idle`, but the idle moment it waits for comes after the
 * page's first contentful paint is on screen. A cold browser can spend half a second compiling the sheet's shaders
 * before that frame shows, and `client:idle` fetched React in the meantime, so the island's scripts loaded before the
 * name had painted and Lighthouse could count them toward LCP (ADR 3). After the paint, they can't.
 */

/** How long to wait for the paint before hydrating anyway: a tab opened in the background doesn't paint. */
export const PAINT_WAIT_MS = 3000;

/** What the gate uses of the browser, so a test can hand it fakes. */
export interface PaintGateHost {
  PerformanceObserver?: {
    new (callback: PerformanceObserverCallback): Pick<PerformanceObserver, 'observe' | 'disconnect'>;
    readonly supportedEntryTypes?: readonly string[];
  };
  requestIdleCallback?: (callback: () => void) => unknown;
  setTimeout: (callback: () => void, ms: number) => unknown;
}

/**
 * Calls `run` once, at the first idle moment after the first contentful paint, or after `PAINT_WAIT_MS` without one.
 * A browser that reports no paint entries gets `client:idle`'s behavior: the next idle moment, or 200 ms where there
 * is no idle callback.
 */
export function afterFirstPaint(host: PaintGateHost, run: () => void, waitMs = PAINT_WAIT_MS): void {
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    if (host.requestIdleCallback) host.requestIdleCallback(run);
    else host.setTimeout(run, 200);
  };

  const Observer = host.PerformanceObserver;
  if (!Observer?.supportedEntryTypes?.includes('paint')) {
    start();
    return;
  }
  const observer = new Observer((list) => {
    if (list.getEntries().some((entry) => entry.name === 'first-contentful-paint')) {
      observer.disconnect();
      start();
    }
  });
  observer.observe({ type: 'paint', buffered: true });
  host.setTimeout(start, waitMs);
}

// The directive is registered in the site's Astro config; this lets a component take it.
declare global {
  namespace Astro {
    interface ClientDirectives {
      'client:afterpaint'?: boolean;
    }
  }
}

const afterPaintDirective: ClientDirective = (load) => {
  afterFirstPaint(window, async () => {
    const hydrate = await load();
    await hydrate();
  });
};

export default afterPaintDirective;

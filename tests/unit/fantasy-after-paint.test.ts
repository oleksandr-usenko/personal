import { describe, expect, it } from 'vitest';
import { PAINT_WAIT_MS, afterFirstPaint, type PaintGateHost } from '../../src/lib/fantasy/after-paint';

/**
 * A browser the gate can be driven through by hand: the paint observer's entries, the idle callback and the timers
 * fire only when the test says so.
 */
function fakeHost({ paintEntries = true, observer = true, idle = true } = {}) {
  const observers: { callback: PerformanceObserverCallback; type?: string; buffered?: boolean; live: boolean }[] = [];
  const idleQueue: (() => void)[] = [];
  const timers: { callback: () => void; ms: number }[] = [];

  class FakeObserver {
    static readonly supportedEntryTypes = paintEntries ? ['paint', 'largest-contentful-paint'] : ['resource'];
    readonly #record: (typeof observers)[number];
    constructor(callback: PerformanceObserverCallback) {
      this.#record = { callback, live: false };
      observers.push(this.#record);
    }
    observe(options: PerformanceObserverInit) {
      Object.assign(this.#record, { type: options.type, buffered: options.buffered, live: true });
    }
    disconnect() {
      this.#record.live = false;
    }
  }

  const host: PaintGateHost = {
    setTimeout: (callback, ms) => timers.push({ callback, ms }),
    ...(observer ? { PerformanceObserver: FakeObserver } : {}),
    ...(idle ? { requestIdleCallback: (callback: () => void) => idleQueue.push(callback) } : {}),
  };

  return {
    host,
    observers,
    timers,
    /** Reports a paint entry to every observer still listening, as the browser does once the frame is on screen. */
    paint(name: 'first-paint' | 'first-contentful-paint') {
      for (const o of observers.filter((o) => o.live)) {
        const list = { getEntries: () => [{ name, entryType: 'paint' }] } as unknown as PerformanceObserverEntryList;
        o.callback(list, o as unknown as PerformanceObserver);
      }
    },
    runIdle() {
      for (const callback of idleQueue.splice(0)) callback();
    },
    runTimers(ms: number) {
      for (const t of timers.filter((t) => t.ms === ms)) t.callback();
    },
  };
}

describe('afterFirstPaint', () => {
  it('waits for the first contentful paint, then runs at the next idle moment', () => {
    const browser = fakeHost();
    let runs = 0;
    afterFirstPaint(browser.host, () => runs++);

    expect(browser.observers).toHaveLength(1);
    expect(browser.observers[0]).toMatchObject({ type: 'paint', buffered: true, live: true });

    browser.runIdle();
    browser.paint('first-paint');
    browser.runIdle();
    expect(runs).toBe(0);

    browser.paint('first-contentful-paint');
    expect(runs).toBe(0);
    expect(browser.observers[0]!.live).toBe(false);

    browser.runIdle();
    expect(runs).toBe(1);
  });

  it('runs once, when the paint comes before the timer', () => {
    const browser = fakeHost();
    let runs = 0;
    afterFirstPaint(browser.host, () => runs++);

    browser.paint('first-contentful-paint');
    browser.runIdle();
    browser.runTimers(PAINT_WAIT_MS);
    browser.runIdle();

    expect(runs).toBe(1);
  });

  it('runs anyway after its wait when no paint comes, as in a tab opened in the background', () => {
    const browser = fakeHost();
    let runs = 0;
    afterFirstPaint(browser.host, () => runs++);

    expect(browser.timers.map((t) => t.ms)).toEqual([PAINT_WAIT_MS]);
    browser.runTimers(PAINT_WAIT_MS);
    browser.runIdle();
    expect(runs).toBe(1);

    browser.paint('first-contentful-paint');
    browser.runIdle();
    expect(runs).toBe(1);
  });

  it('behaves like client:idle in a browser that reports no paint entries', () => {
    const browser = fakeHost({ paintEntries: false });
    let runs = 0;
    afterFirstPaint(browser.host, () => runs++);

    expect(browser.observers).toHaveLength(0);
    browser.runIdle();
    expect(runs).toBe(1);
  });

  it('behaves like client:idle in a browser without PerformanceObserver', () => {
    const browser = fakeHost({ observer: false });
    let runs = 0;
    afterFirstPaint(browser.host, () => runs++);

    browser.runIdle();
    expect(runs).toBe(1);
  });

  it('waits 200 ms instead of an idle callback where there is none, as client:idle does', () => {
    const browser = fakeHost({ idle: false });
    let runs = 0;
    afterFirstPaint(browser.host, () => runs++);

    browser.paint('first-contentful-paint');
    expect(runs).toBe(0);
    browser.runTimers(200);
    expect(runs).toBe(1);
  });
});

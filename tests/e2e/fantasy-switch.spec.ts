import { type CDPSession, expect, type Locator, type Page, test } from '@playwright/test';
import { wordsFor } from '../../src/data/words';
import { HOME_PATHS, LOCALE_INFO, LOCALES, type Locale } from '../../src/lib/locales';
import { arrival, pageErrors, revealed, settled } from '../helpers/arrival';
import { BAR_FROM, barOf, codeName, middle, wordsOf } from '../helpers/bar';
import { type Box, inside, overlaps } from '../helpers/boxes';
import { fontsDrawing } from '../helpers/fonts';
import { homeReady, openBeforeCovers } from '../helpers/late';
import { resize } from '../helpers/window';

// How a home page and a fantasy page arrive (site spec §7.1): the golden haze when the mode changes, a quick crossfade between
// two tabs, nothing otherwise. The arriving page decides, and marks what it decided on <html> as `data-arrival`.
// `pagereveal` fires after the page's script has run and sometimes after `load`, so every check of it waits.

// Records each view-transition animation's pseudo-element and timing once the transition is ready and the haze, when it
// is held at its start, has been let go: until then the arriving page has no animation.
const recordTransitions = (page: Page) =>
  page.addInitScript(() => {
    addEventListener('pagereveal', (event) => {
      (event as Event & { viewTransition?: ViewTransition | null }).viewTransition?.ready.then(
        () => {
          const root = document.documentElement;
          const record = () => {
            if ('hold' in root.dataset) return;
            (window as unknown as { __vt: unknown }).__vt = document.getAnimations().map((animation) => {
              const effect = animation.effect as KeyframeEffect;
              const { duration, delay } = effect.getComputedTiming();
              return { pseudo: effect.pseudoElement, duration, delay };
            });
          };
          record();
          new MutationObserver(record).observe(root, { attributeFilter: ['data-hold'] });
        },
        () => {}, // a skipped transition rejects ready: not an error here
      );
    });
  });

const timingOf = (page: Page, pseudo: string) =>
  page.evaluate((p) => {
    const recorded = (window as unknown as { __vt?: { pseudo: string; duration: number; delay: number }[] }).__vt;
    const found = (recorded ?? []).find((a) => a.pseudo === p);
    return found ? { duration: found.duration, delay: found.delay } : null;
  }, pseudo);

type Hold = {
  /** Every time `data-hold` was set or taken off, and whether the page had reported its first paint by then. */
  changes: { held: boolean; painted: boolean }[];
  /** The leaving page's animation, and how many the arriving page has, once the transition was ready. */
  ready?: { held: boolean; leaving?: { playState: string; currentTime: number }; arriving: number };
};

/** Records how the arriving page holds the haze at its start. */
const recordHold = (page: Page) =>
  page.addInitScript(() => {
    const hold: Hold = ((window as unknown as { __hold: Hold }).__hold = { changes: [] });
    const held = () => 'hold' in document.documentElement.dataset;
    // From the document: `<html>` isn't there yet.
    new MutationObserver((changes) => {
      const painted = performance.getEntriesByName('first-contentful-paint').length > 0;
      for (const _ of changes) hold.changes.push({ held: held(), painted });
    }).observe(document, { subtree: true, attributeFilter: ['data-hold'] });
    addEventListener('pagereveal', (event) => {
      (event as Event & { viewTransition?: ViewTransition | null }).viewTransition?.ready.then(
        () => {
          const of = (pseudo: string) =>
            document.getAnimations().filter((a) => (a.effect as KeyframeEffect).pseudoElement === pseudo);
          const [leaving] = of('::view-transition-old(root)');
          hold.ready = {
            held: held(),
            leaving: leaving && { playState: leaving.playState, currentTime: Number(leaving.currentTime) },
            arriving: of('::view-transition-new(root)').length,
          };
        },
        () => {}, // skipped
      );
    });
  });

const holdOf = (page: Page) => page.evaluate(() => (window as unknown as { __hold: Hold }).__hold);

// Whether any stylesheet holds a @view-transition rule, at the top level or inside a grouping rule.
const optsIn = (page: Page) =>
  page.evaluate(() => {
    const has = (rules: CSSRuleList): boolean =>
      [...rules].some(
        (rule) =>
          rule.constructor.name === 'CSSViewTransitionRule' ||
          ('cssRules' in rule && has((rule as CSSGroupingRule).cssRules)),
      );
    return [...document.styleSheets].some((sheet) => has(sheet.cssRules));
  });

/** The switch on a page in `locale`; the sheet is in English. */
const modeSwitch = (page: Page, locale: Locale = 'en') =>
  page.getByRole('navigation', { name: wordsFor(locale).header.modeLabel });

/**
 * Has DevTools tell when the page at `path`, the next one the visitor goes to, has painted for the first time: without
 * JavaScript the page can't be asked. A transition that plays has started its animations by then.
 */
async function paintsAt(devtools: CDPSession, path: string): Promise<{ painted: Promise<void> }> {
  const { promise: painted, resolve } = Promise.withResolvers<void>();
  let arrived: string | undefined;
  devtools.on('Page.frameNavigated', ({ frame }) => {
    if (frame.parentId === undefined && new URL(frame.url).pathname === path) arrived = frame.loaderId;
  });
  // The page already open has its own first paint, which DevTools may report again: the loader tells the two apart.
  devtools.on('Page.lifecycleEvent', ({ name, loaderId }) => {
    if (name === 'firstContentfulPaint' && loaderId === arrived) resolve();
  });
  await devtools.send('Page.enable');
  await devtools.send('Page.setLifecycleEventsEnabled', { enabled: true });
  return { painted };
}

/**
 * The boxes of the switch and its two links on the page at `path`, in `locale`, at each of `widths`: the switch's height
 * is fixed, so its box alone wouldn't show a link that moved. On the way, the switch stands inside the bar's frame, as
 * far from its top as from its right side, and clear of the bar's other links.
 */
async function switchBoxes(page: Page, path: string, locale: Locale, widths: number[]): Promise<Box[][]> {
  await page.goto(path);
  // A late font would move it.
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const modes = modeSwitch(page, locale);
  const parts = [modes, ...(await modes.getByRole('link').all())];
  expect(parts.length, `the switch and its links on ${path}`).toBe(3);
  const others = await barOf(page).locator('a:not(.mode-switch a)').all();
  expect(others.length).toBeGreaterThan(0);

  const boxes: Box[][] = [];
  for (const width of widths) {
    await resize(page, width);
    const [place, ...links] = await Promise.all(parts.map(async (part) => (await part.boundingBox())!));
    boxes.push([place!, ...links]);

    const frame = (await barOf(page).boundingBox())!;
    expect(inside(place!, frame), `the switch inside the frame on ${path} at ${width}px`).toBe(true);
    const [above, beside] = [place!.y - frame.y, frame.x + frame.width - place!.x - place!.width];
    expect(Math.abs(above - beside), `its two insets on ${path} at ${width}px`).toBeLessThanOrEqual(0.5);
    for (const link of others) {
      const box = await link.boundingBox();
      // One of the language codes steps aside in some windows.
      if (box === null) continue;
      const clear = !overlaps(place!, box);
      expect(clear, `the switch clear of "${await link.textContent()}" on ${path} at ${width}px`).toBe(true);
    }
  }
  return boxes;
}

/** Neither the switch nor a link in it stands anywhere else on a home page than on the sheet, at any of `widths`. */
async function expectHeldStill(page: Page, widths: number[]): Promise<void> {
  const inFantasy = await switchBoxes(page, '/fantasy', 'en', widths);
  for (const locale of LOCALES) {
    const { home } = LOCALE_INFO[locale];
    const inFormal = await switchBoxes(page, home, locale, widths);
    for (const [at, width] of widths.entries()) {
      for (const [part, box] of inFormal[at]!.entries()) {
        for (const side of ['x', 'y', 'width', 'height'] as const) {
          const moved = Math.abs(box[side] - inFantasy[at]![part]![side]);
          const what = `${['the switch', 'Formal', 'Fantasy'][part]} on ${home}: ${side} at ${width}px`;
          expect(moved, what).toBeLessThanOrEqual(0.5);
        }
      }
    }
  }
}

/** Opens the home page in `locale` and presses the switch's "Fantasy". */
async function switchToFantasy(page: Page, locale: Locale = 'en'): Promise<void> {
  await page.goto(LOCALE_INFO[locale].home);
  await revealed(page);
  await modeSwitch(page, locale).getByRole('link', { name: 'Fantasy', exact: true }).click();
  await expect(page).toHaveURL('/fantasy');
}

/** Goes from the Character tab to Raids by the tab bar. */
async function openRaids(page: Page): Promise<void> {
  await page.goto('/fantasy');
  await revealed(page);
  await page
    .getByRole('navigation', { name: 'Character sheet' })
    .getByRole('link', { name: 'Raids', exact: true })
    .click();
  await expect(page).toHaveURL('/fantasy/raids');
}

test.describe('arriving on a fantasy page', () => {
  test('arrives without a transition on a direct visit', async ({ page }) => {
    await page.goto('/fantasy');
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'none');
  });

  test('crossfades between tabs', async ({ page }) => {
    await recordTransitions(page);
    await openRaids(page);
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'fantasy-tab');
    // The browser's own crossfade takes 250 ms: 150 shows that haze.css applies.
    await expect.poll(() => timingOf(page, '::view-transition-old(root)')).toEqual({ duration: 150, delay: 0 });
  });

  test('leaves no page error when it skips a transition', async ({ page }) => {
    // The page being left skips first where it can. Kept from it, as in a browser that doesn't say where the visitor
    // goes, the skip falls to the arriving page, which lives on to report the error.
    await page.addInitScript(() => addEventListener('pageswap', (event) => event.stopImmediatePropagation()));
    const errors = pageErrors(page);
    await page.goto('/fantasy/sent');
    await revealed(page);
    await page.getByRole('link', { name: 'Back to the character sheet', exact: true }).click();
    await expect(page).toHaveURL('/fantasy');
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'none');
    await settled(page);
    expect(errors).toEqual([]);
  });

  test('plays nothing under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await recordTransitions(page);
    await openRaids(page);
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'none');
    expect(await timingOf(page, '::view-transition-old(root)')).toBeNull();
  });
});

test.describe('switching modes', () => {
  for (const locale of LOCALES) {
    test(`plays the golden haze into fantasy, from ${LOCALE_INFO[locale].home}`, async ({ page }) => {
      await recordTransitions(page);
      await switchToFantasy(page, locale);
      await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-fantasy');
      await expect.poll(() => timingOf(page, '::view-transition-old(root)')).toEqual({ duration: 550, delay: 0 });
      await expect.poll(() => timingOf(page, '::view-transition-new(root)')).toEqual({ duration: 650, delay: 300 });
    });
  }

  test('holds the haze until the sheet has painted', async ({ page }) => {
    // Without its 600 ms limit, only the paint can end the hold.
    await page.addInitScript(() => {
      const { setTimeout } = window;
      window.setTimeout = ((run: TimerHandler, ms?: number, ...rest: unknown[]) =>
        ms === 600 ? 0 : setTimeout(run, ms, ...rest)) as typeof window.setTimeout;
    });
    await recordHold(page);
    await switchToFantasy(page);
    await expect.poll(async () => (await holdOf(page)).changes).toEqual([
      { held: true, painted: false },
      { held: false, painted: true },
    ]);
    expect((await holdOf(page)).ready).toEqual({
      held: true,
      leaving: { playState: 'paused', currentTime: 0 },
      arriving: 0,
    });
  });

  test('lets go at 600 ms when no paint is reported', async ({ page }) => {
    await page.addInitScript(() => {
      const { observe } = PerformanceObserver.prototype;
      PerformanceObserver.prototype.observe = function (options) {
        if (options?.type !== 'paint') observe.call(this, options);
      };
      // Timers run in the order they are due, so on a busy machine too the page's own comes between these two.
      const looks: Record<number, boolean> = ((window as unknown as { __looks: object }).__looks = {});
      addEventListener('pagereveal', () => {
        for (const ms of [590, 800]) setTimeout(() => (looks[ms] = 'hold' in document.documentElement.dataset), ms);
      });
    });
    await recordTransitions(page);
    await switchToFantasy(page);
    const looks = () => page.evaluate(() => (window as unknown as { __looks: object }).__looks);
    await expect.poll(looks).toEqual({ 590: true, 800: false });
    // Then the haze plays, as ever.
    expect(await timingOf(page, '::view-transition-old(root)')).toEqual({ duration: 550, delay: 0 });
    expect(await timingOf(page, '::view-transition-new(root)')).toEqual({ duration: 650, delay: 300 });
  });

  test('holds nothing on Back, on a reload, between tabs, into formal or under reduced motion', async ({ page }) => {
    await recordHold(page);
    /** The page at `path` arrived as `arrived`, and `data-hold` was never set on it. */
    const neverHeld = async (how: string, path: string, arrived: string) => {
      await expect(page, how).toHaveURL(path);
      await expect(arrival(page), how).toHaveAttribute('data-arrival', arrived);
      expect((await holdOf(page)).changes, how).toEqual([]);
    };
    const press = (name: 'Formal' | 'Fantasy') => modeSwitch(page).getByRole('link', { name, exact: true }).click();

    await page.goto('/fantasy');
    await neverHeld('a direct visit', '/fantasy', 'none');
    await press('Formal');
    await neverHeld('into formal', '/', 'into-formal');
    await page.goBack();
    await neverHeld('Back into fantasy', '/fantasy', 'into-fantasy');
    await page.goForward();
    await neverHeld('Forward into formal', '/', 'into-formal');

    await press('Fantasy');
    await expect.poll(async () => (await holdOf(page)).changes.length, 'the switch itself').toBeGreaterThan(0);
    await page.reload();
    await neverHeld('a reload', '/fantasy', 'none');
    await page.goBack();
    await neverHeld('Back into formal', '/', 'into-formal');
    await page.goForward();
    await neverHeld('Forward into fantasy', '/fantasy', 'into-fantasy');

    await openRaids(page);
    await neverHeld('between tabs', '/fantasy/raids', 'fantasy-tab');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await switchToFantasy(page);
    await neverHeld('under reduced motion', '/fantasy', 'none');
  });

  for (const locale of LOCALES) {
    const { home } = LOCALE_INFO[locale];
    test(`fades back to formal, to ${home}`, async ({ page }) => {
      await recordTransitions(page);
      await switchToFantasy(page, locale);
      await revealed(page);
      await modeSwitch(page).getByRole('link', { name: 'Formal', exact: true }).click();
      await expect(page).toHaveURL(home);
      await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-formal');
      await expect.poll(() => timingOf(page, '::view-transition-old(root)')).toEqual({ duration: 450, delay: 0 });
      await expect.poll(() => timingOf(page, '::view-transition-new(root)')).toEqual({ duration: 450, delay: 0 });
    });
  }

  test('plays on Back, in the direction travelled', async ({ page }) => {
    await switchToFantasy(page);
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-fantasy');
    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-formal');
  });

  test('holds the switch still between the modes', async ({ page }) => {
    // Each breakpoint of either bar from both sides, phones, a tablet, the width from which the home page's padding
    // follows its content, and wide windows.
    const breakpoints = [...Object.values(BAR_FROM), 600, 900].flatMap((from) => [from - 1, from]);
    await expectHeldStill(page, [320, 360, 390, 768, 1024, 1240, 1280, 1890, ...breakpoints].sort((a, b) => a - b));
  });

  // A page set in another font brings those letters of the sheet's (bar.css), or the words would change with the mode.
  test('sets the two words in the same font in both modes', async ({ page }) => {
    const fontsOn = async (path: string) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready.then(() => true));
      return fontsDrawing(page, '.mode-switch a');
    };
    const onTheSheet = await fontsOn('/fantasy');
    // The files call it both "Karla" and "Karla SemiBold", and which of the two is told may depend on the system.
    expect(onTheSheet).toEqual([expect.stringMatching(/^Karla(?: SemiBold)?$/)]);
    for (const home of HOME_PATHS) expect(await fontsOn(home), home).toEqual(onTheSheet);
  });

  test('holds the switch still beside a scrollbar that takes room', async ({ playwright, baseURL }) => {
    // Playwright hides scrollbars. On Windows, by default, one takes some of the page's width, but none of its vw.
    const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
    try {
      const page = await browser.newPage({ baseURL });
      await page.goto('/');
      const scrollbar = await page.evaluate(() => innerWidth - document.documentElement.clientWidth);
      test.skip(scrollbar === 0, 'This browser draws its scrollbar over the page.');
      await expectHeldStill(page, [1280, 1890]);
    } finally {
      await browser.close();
    }
  });

  test("sets every word in the bar on the frame's middle", async ({ page }) => {
    /** The middles of the words in `links` and of the switch, on the open page, in `locale`, at one width. */
    const middlesAt = async (width: number, locale: Locale, links: Locator) => {
      await resize(page, width);
      const words = (await wordsOf(links)).map(({ text, box }) => ({ part: text, at: middle(box) }));
      return [...words, { part: 'the switch', at: middle((await modeSwitch(page, locale).boundingBox())!) }];
    };
    for (const [path, locale, widths] of [
      ['/fantasy/mounts', 'en', [900, 1280, 1890]],
      ...LOCALES.map((locale) => [LOCALE_INFO[locale].home, locale, [BAR_FROM.oneLine, 1280, 1890]] as const),
    ] as const) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready.then(() => true));
      for (const width of widths) {
        const middles = await middlesAt(width, locale, barOf(page).getByRole('link'));
        expect(middles.length).toBeGreaterThan(5);
        const frame = middle((await barOf(page).boundingBox())!);
        for (const { part, at } of middles) {
          expect(Math.abs(at - frame), `${part} on ${path} at ${width}px`).toBeLessThanOrEqual(0.5);
        }
      }
    }

    // On a phone the language codes, the CV link and the switch share the home page's first line.
    const codes = LOCALES.map((locale) => LOCALE_INFO[locale].code);
    for (const locale of LOCALES) {
      const path = LOCALE_INFO[locale].home;
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const firstLine = page.locator('.lang-switch a, .site-cv-link, .site-header .mode-switch a');
      const middles = await middlesAt(390, locale, firstLine);
      expect(middles.map(({ part }) => part)).toEqual([...codes, 'CV', 'Formal', 'Fantasy', 'the switch']);
      for (const { part, at } of middles) {
        expect(Math.abs(at - middles.at(-1)!.at), `${part} on ${path} at 390px`).toBeLessThanOrEqual(0.5);
      }
    }
  });

  test('shows the switch only where it plays', async ({ page }) => {
    await page.goto('/');
    await expect(modeSwitch(page)).toHaveCount(1);
    for (const path of ['/cv', '/contact/sent', '/contact/error?reason=invalid', '/no-such-page']) {
      await page.goto(path);
      await expect(modeSwitch(page), path).toHaveCount(0);
    }
  });

  test('skips every other navigation', async ({ page }) => {
    await page.goto('/no-such-page');
    await page.getByRole('link', { name: 'Go to the home page', exact: true }).click();
    await expect(page).toHaveURL('/');
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'none');

    await page.getByRole('banner').getByRole('link', { name: 'CV', exact: true }).click();
    await expect(page).toHaveURL('/cv');
    await expect(page.locator('h1')).toBeVisible();
    await expect(arrival(page)).not.toHaveAttribute('data-arrival');
  });

  // The CV page doesn't opt in and has no script to handle a transition the browser gives up on.
  for (const [from, landmark] of [['/', 'banner'], ['/fantasy', 'contentinfo']] as const) {
    test(`leaves no page error on the CV page, coming from ${from}`, async ({ page }) => {
      const errors = pageErrors(page);
      await page.goto(from);
      await revealed(page);
      await page.getByRole(landmark).getByRole('link', { name: 'CV', exact: true }).click();
      await expect(page).toHaveURL('/cv');
      await settled(page);
      expect(errors).toEqual([]);
    });
  }

  test('switches at once under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await switchToFantasy(page);
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'none');
  });

  test('keeps the switch the only link into fantasy mode', async ({ page }) => {
    for (const [path, links] of [['/', 1], ['/contact/sent', 0], ['/no-such-page', 0]] as const) {
      await page.goto(path);
      await expect(page.getByRole('contentinfo'), path).toBeVisible();
      await expect(page.locator('a[href^="/fantasy"]'), path).toHaveCount(links);
    }
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('switches without JavaScript', async ({ page }) => {
      await page.goto('/');
      await modeSwitch(page).getByRole('link', { name: 'Fantasy', exact: true }).click();
      await expect(page).toHaveURL('/fantasy');
      await modeSwitch(page).getByRole('link', { name: 'Formal', exact: true }).click();
      await expect(page).toHaveURL('/');
    });

    // The home page's own animations, in CSS alone: the portrait's ring and the career line. DevTools reports the ones
    // already on a page as soon as it is asked to listen, however long after the load, and the career line's never end.
    // A new one that starts by itself joins the list.
    const OWN_ANIMATIONS = ['portrait-ring', 'roles-grow', 'roles-reach'];

    // Both pages opt in, so with no script to name or skip the transition the browser would play a fade of its own.
    for (const [from, bar, link, to] of [
      ['/', 'Site mode', 'Fantasy', '/fantasy'],
      ['/fantasy', 'Character sheet', 'Raids', '/fantasy/raids'],
      ['/', 'Language', codeName('en', 'es'), '/es'],
      ['/uk', wordsFor('uk').header.modeLabel, 'Fantasy', '/fantasy'],
    ] as const) {
      test(`animates nothing without JavaScript, from ${from} to ${to}`, async ({ page }) => {
        const played: string[] = [];
        const devtools = await page.context().newCDPSession(page);
        // A hovered link's color change is a CSSTransition.
        devtools.on('Animation.animationStarted', ({ animation }) => {
          if (animation.type === 'CSSAnimation' && !OWN_ANIMATIONS.includes(animation.name)) played.push(animation.name);
        });
        await page.goto(from);
        await devtools.send('Animation.enable');
        const { painted } = await paintsAt(devtools, to);
        await page.getByRole('navigation', { name: bar }).getByRole('link', { name: link, exact: true }).click();
        await painted;
        // DevTools answers in order: once it has answered this, every animation started before it has been reported.
        await devtools.send('Page.getFrameTree');
        expect(
          played,
          "nothing plays without a script to name the transition; if this is a new animation of the home page's own, " +
            'add it to OWN_ANIMATIONS',
        ).toEqual([]);
      });
    }
  });
});

// Before the first switch, a new browser gets to compile what the sheet and the haze are drawn with: a sample of it is
// drawn for two frames once the pointer or the keyboard reaches a link to fantasy mode.
test.describe('the warm-up on the home page', () => {
  /** Anything of the sample in the document: waiting in its template, it isn't there. */
  const sample = (page: Page) => page.locator('[class*="hw-"]');
  const whole = (page: Page) => page.locator('body > .hw-sample');
  const fantasy = (page: Page) => modeSwitch(page).getByRole('link', { name: 'Fantasy', exact: true });

  /**
   * Opens the home page with its frames stopped, so that the sample stays until the test lets them pass. The warm-up's
   * script loads after the first paint, by the clock that stops them, so it has to be there first.
   */
  async function openStopped(page: Page): Promise<void> {
    await page.clock.install({ time: 0 });
    await page.goto('/');
    await homeReady(page);
    await page.clock.pauseAt(60_000);
  }
  /** Lets one frame pass: the page's clock draws one every 16 ms. */
  const frame = (page: Page) => page.clock.runFor(16);

  test('draws nothing until a link to fantasy mode is reached, then one sample for two frames', async ({ page }) => {
    await openStopped(page);
    await page.waitForLoadState('networkidle');
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.getByRole('banner').getByRole('link', { name: 'CV', exact: true }).hover();
    await expect(sample(page)).toHaveCount(0);

    await fantasy(page).hover();
    await expect(whole(page)).toHaveCount(1);
    await expect(whole(page)).toHaveAttribute('aria-hidden', 'true');
    const look = await whole(page).evaluate((el) => {
      const { position, width, height, opacity, pointerEvents } = getComputedStyle(el);
      return { position, width, height, opacity, pointerEvents, moving: el.getAnimations({ subtree: true }).length };
    });
    expect(look).toEqual({
      ...{ position: 'fixed', width: '360px', height: '200px' },
      ...{ opacity: '0.004', pointerEvents: 'none', moving: 0 },
    });
    await frame(page);
    await frame(page);
    await expect(whole(page)).toHaveCount(1);
    // The third frame's callback takes it away, before that frame is drawn.
    await frame(page);
    await expect(sample(page)).toHaveCount(0);
    expect(requests).toEqual([]);

    // Never a second one on this page view.
    await fantasy(page).focus();
    await expect(sample(page)).toHaveCount(0);
  });

  test('draws the same sample for the keyboard on the switch', async ({ page }) => {
    await openStopped(page);
    await modeSwitch(page).getByRole('link', { name: 'Formal', exact: true }).focus();
    await expect(sample(page)).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(fantasy(page)).toBeFocused();
    await expect(whole(page)).toHaveCount(1);
    for (let n = 0; n < 3; n++) await frame(page);
    await expect(sample(page)).toHaveCount(0);
  });

  // The script loads after the first paint (ADR 3), and by then a visitor can be on the switch.
  for (const [who, reach] of [
    ['the pointer', (page: Page) => fantasy(page).hover()],
    [
      'the keyboard',
      async (page: Page) => {
        await modeSwitch(page).getByRole('link', { name: 'Formal', exact: true }).focus();
        await page.keyboard.press('Tab');
      },
    ],
  ] as const) {
    test(`draws the sample once its script comes, for ${who} that is on the switch already`, async ({ page }) => {
      await page.clock.install({ time: 0 });
      const letCome = await openBeforeCovers(page, '/');
      await page.clock.pauseAt(60_000);
      await reach(page);
      expect(await fantasy(page).evaluate((link) => link.matches(':hover, :focus'))).toBe(true);
      await expect(sample(page)).toHaveCount(0);
      await letCome();
      await expect(whole(page)).toHaveCount(1);
      for (let n = 0; n < 3; n++) await frame(page);
      await expect(sample(page)).toHaveCount(0);
    });
  }

  // Nothing plays there, so there is nothing to get ready for.
  for (const [where, prepare] of [
    ['under reduced motion', (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })],
    [
      'in a browser without view transitions between pages',
      (page: Page) => page.addInitScript(() => delete (window as { onpagereveal?: unknown }).onpagereveal),
    ],
  ] as const) {
    test(`draws nothing ${where}`, async ({ page }) => {
      await prepare(page);
      await openStopped(page);
      await fantasy(page).hover();
      await fantasy(page).focus();
      await expect(sample(page)).toHaveCount(0);
    });
  }
});

test('opts in on the home page and fantasy pages only', async ({ page }) => {
  const pages: [path: string, optsIn: boolean][] = [
    ...HOME_PATHS.map((home) => [home, true] as [string, boolean]),
    ['/fantasy', true],
    ['/fantasy/raids', true],
    ['/fantasy/sent', true],
    ['/fantasy/error?reason=invalid', true],
    ['/cv', false],
    ['/contact/sent', false],
    ['/contact/error?reason=invalid', false],
    ['/no-such-page', false],
  ];
  for (const [path, expected] of pages) {
    await page.goto(path);
    expect(await optsIn(page), path).toBe(expected);
  }
});

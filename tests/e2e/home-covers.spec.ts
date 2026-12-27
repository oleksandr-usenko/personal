import { devices, expect, test, type Browser, type BrowserContextOptions, type Locator, type Page } from '@playwright/test';
import { cv } from '../../src/data/cv';
import { homeReady, openBeforeCovers } from '../helpers/late';

/**
 * What moves in each cover, by animation name. Written out: a selector that stops matching, a mistyped keyframe name or
 * an element that lost its scope would each drop one without a sign.
 */
const MOTION: Record<string, string[]> = {
  apunterra: ['ap-draw', 'ap-pick', 'ap-pop', 'ap-sheet', 'ap-sip'],
  lessonberg: ['lb-drop', 'lb-fill', 'lb-inspect', 'lb-pick', 'lb-rise'],
  twind: [
    ...['tw-bad', 'tw-box', 'tw-box', 'tw-box', 'tw-box', 'tw-draw', 'tw-draw', 'tw-draw', 'tw-draw'],
    ...['tw-gap', 'tw-point', 'tw-pop', 'tw-rise', 'tw-rise', 'tw-send'],
  ],
  acteamo: [
    ...['ac-arrive', 'ac-brow', 'ac-carry', 'ac-closeup', 'ac-draw', 'ac-lift'],
    ...['ac-nod', 'ac-pop', 'ac-show', 'ac-stop', 'ac-tick', 'ac-untick'],
  ],
};
/** The pause before a hover plays a cover, in ms (`covers.ts`). */
const HOVER_DELAY = 120;

const tileOf = (page: Page, name: string) =>
  page.locator('#portfolio article').filter({ has: page.getByRole('heading', { name, exact: true }) });
const sceneOf = (page: Page, name: string) => tileOf(page, name).locator('.scene');

/** Puts the mouse on a cover. The tile's link lies over it, so Playwright must not wait for the cover itself. */
const hover = (page: Page, name: string) => tileOf(page, name).locator('.tile-cover').hover({ force: true });

/**
 * Opens the home page with its timers stopped: the hover's pause runs on `page.clock`, never on real time. The covers'
 * script loads by those timers too, so it has to be there first.
 */
async function openStopped(page: Page) {
  await page.clock.install({ time: 0 });
  await page.goto('/');
  await homeReady(page);
  await page.clock.pauseAt(60_000);
}

type Run = { from: number; to: number; rate: number };

/**
 * Keeps every start of an animation (the time it was at, the time it set off from and its rate) and stops it there, so
 * that a test moves the time itself and real time decides nothing.
 */
const holdRuns = (page: Page) =>
  page.addInitScript(() => {
    const runs: Run[] = ((window as unknown as { __runs: Run[] }).__runs = []);
    const play = Animation.prototype.play;
    Animation.prototype.play = function () {
      // Rounded: setting a rate can leave a time a hair off.
      const now = () => Math.round(Number(this.currentTime));
      const from = now();
      play.call(this);
      runs.push({ from, to: now(), rate: this.playbackRate });
      this.pause();
    };
  });
/** The starts since the last call. */
const takeRuns = (page: Page) => page.evaluate(() => (window as unknown as { __runs: Run[] }).__runs.splice(0));

const animationsOf = (scene: Locator) =>
  scene.evaluate((el) =>
    el
      .getAnimations({ subtree: true })
      .map((animation) => {
        const { endTime, iterations } = animation.effect!.getComputedTiming();
        const { currentTime, playState } = animation;
        const name = (animation as CSSAnimation).animationName;
        return { name, endTime: Number(endTime), iterations, currentTime: Number(currentTime), playState };
      })
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
/** The times a scene's animations are at, each once. */
const timesOf = async (scene: Locator) => [...new Set((await animationsOf(scene)).map((animation) => animation.currentTime))];
const moveTo = (scene: Locator, time: number) =>
  scene.evaluate((el, time) => el.getAnimations({ subtree: true }).forEach((a) => (a.currentTime = time)), time);
/** Moves a scene to the end of its run: the last picture going on, the first one going back. */
const finishAll = (scene: Locator) =>
  scene.evaluate((el) => el.getAnimations({ subtree: true }).forEach((animation) => animation.finish()));

/** How every element of a scene looks: what the animations change. */
const lookOf = (scene: Locator) =>
  scene.evaluate((el) =>
    [...el.querySelectorAll('*')].map((node) => {
      const style = getComputedStyle(node);
      // An animation at its end can say "nothing" in more words than a style does.
      const moved = style.transform !== 'none' && !new DOMMatrix(style.transform).isIdentity;
      const shadow = style.boxShadow.startsWith('rgba(0, 0, 0, 0)') ? 'none' : style.boxShadow;
      return [
        ...[style.opacity, moved ? style.transform : 'none', style.color, style.backgroundColor, style.borderColor],
        ...[shadow, style.width, parseFloat(style.strokeDashoffset)],
      ].join('|');
    }),
  );
/** The finished pictures, as a visitor without motion sees them. */
async function finishedLooks(browser: Browser) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto('/');
  const looks: Record<string, string[]> = {};
  for (const project of cv.projects) looks[project.id] = await lookOf(sceneOf(page, project.name));
  await page.close();
  return looks;
}

test.describe('the covers at rest', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('every tile has a drawn scene, 16:10, hidden from assistive tech', async ({ page }) => {
    for (const project of cv.projects) {
      const cover = tileOf(page, project.name).locator('.tile-cover');
      const scene = cover.locator('.scene');
      await expect(scene).toHaveCount(1);
      await expect(scene).toHaveAttribute('aria-hidden', 'true');
      await expect(scene.locator('a, button, input, [tabindex]')).toHaveCount(0);
      const [box, inner] = [await cover.boundingBox(), await scene.boundingBox()];
      expect(box!.width / box!.height, project.id).toBeCloseTo(1.6, 1);
      expect(inner, project.id).toEqual(box);
    }
    // The tile's text says what the product is; a screen reader meets no picture.
    await expect(page.locator('#portfolio').getByRole('img')).toHaveCount(0);
  });

  test('no id is on the page twice', async ({ page }) => {
    const ids = await page.locator('[id]').evaluateAll((els) => els.map((el) => el.id));
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  for (const width of [320, 1280]) {
    test(`a scene scales with its cover at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      // Sizes are in cqw: without the cover as their container they would follow the window.
      const cover = (await tileOf(page, 'Apunterra').locator('.tile-cover').boundingBox())!;
      const phone = (await page.locator('.ap-phone').boundingBox())!;
      expect(Math.abs(phone.width - cover.width * 0.32)).toBeLessThanOrEqual(1);
    });

    test(`the Professor's name is on his ribbon at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const name = page.locator('.lb-name');
      await expect(name).toHaveText('Professor Whiskerstein');
      // Where the words are in the picture, as parts of its width and height.
      const words = await name.evaluate((el) => {
        const text = document.createRange();
        text.selectNodeContents(el);
        const [box, art] = [text.getBoundingClientRect(), el.parentElement!.querySelector('img')!.getBoundingClientRect()];
        const middle = (box.top + box.bottom) / 2;
        return {
          left: (box.left - art.left) / art.width,
          right: (box.right - art.left) / art.width,
          middle: (middle - art.top) / art.height,
        };
      });
      // The ribbon's flat front, measured in the artwork: 11-89% across, 81-88% down.
      expect(words.left).toBeGreaterThan(0.11);
      expect(words.right).toBeLessThan(0.89);
      expect(Math.abs(words.middle - 0.845)).toBeLessThan(0.015);
    });
  }

  // 768 px is the last width with one column, where a cover is nearly as wide as the page.
  for (const width of [375, 768, 769, 1280]) {
    test(`loads its artwork at least as wide as it shows at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const images = page.locator('#portfolio .scene img');
      await expect(images).toHaveCount(3);
      for (const image of await images.all()) {
        await expect(image).toHaveAttribute('alt', '');
        await expect(image).toHaveAttribute('loading', 'lazy');
        await image.scrollIntoViewIfNeeded();
        await expect
          .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
          .toBe(true);
        const { loaded, shown } = await image.evaluate((img: HTMLImageElement) => {
          const candidates = img.srcset.split(/,\s+/).map((entry) => entry.trim().split(/\s+/));
          const chosen = candidates.find(([url]) => new URL(url!, location.href).href === img.currentSrc);
          return { loaded: parseInt(chosen![1]!, 10), shown: img.getBoundingClientRect().width };
        });
        expect(loaded).toBeGreaterThanOrEqual(Math.floor(shown));
      }
    });
  }
});

test.describe('the covers in motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test.beforeEach(async ({ page }) => {
    await holdRuns(page);
    await openStopped(page);
  });

  for (const project of cv.projects) {
    test(`${project.name} waits on its first frame, plays from it on hover, and runs back when the mouse leaves`, async ({
      page,
      browser,
    }) => {
      const scene = sceneOf(page, project.name);
      await scene.scrollIntoViewIfNeeded();
      await page.clock.runFor(5_000);
      const waiting = await animationsOf(scene);
      expect(waiting.map((animation) => animation.name)).toEqual(MOTION[project.id]);
      for (const { name, endTime, iterations, currentTime, playState } of waiting) {
        expect({ name, playState, currentTime, iterations }).toEqual({ name, playState: 'paused', currentTime: 0, iterations: 1 });
        expect(endTime, name).toBeLessThan(3_000);
      }
      const last = Math.max(...waiting.map((animation) => animation.endTime));
      const first = await lookOf(scene);
      const { [project.id]: finished } = await finishedLooks(browser);
      expect(first, 'the first frame is not the finished picture').not.toEqual(finished);

      await hover(page, project.name);
      await page.clock.runFor(HOVER_DELAY);
      expect(await takeRuns(page)).toEqual(waiting.map(() => ({ from: 0, to: 0, rate: 1 })));
      expect(await lookOf(scene), 'nothing jumps when it sets off').toEqual(first);
      await finishAll(scene);
      await page.clock.runFor(5_000);
      expect(await lookOf(scene), 'it stays on the finished picture').toEqual(finished);

      await page.mouse.move(0, 0);
      expect(await takeRuns(page)).toEqual(waiting.map(() => ({ from: last, to: last, rate: -3 })));
      await finishAll(scene);
      expect(await timesOf(scene)).toEqual([0]);
      expect(await lookOf(scene)).toEqual(first);
    });
  }

  test('a mouse passing over plays nothing', async ({ page }) => {
    await hover(page, 'Twind');
    await page.clock.runFor(HOVER_DELAY - 20);
    await page.mouse.move(0, 0);
    await page.clock.runFor(1_000);
    expect(await takeRuns(page)).toEqual([]);
  });

  test('a cover turns around where it is, whenever the mouse leaves or comes back', async ({ page }) => {
    const scene = sceneOf(page, 'Acteamo');
    const each = (run: Run) => MOTION.acteamo!.map(() => run);
    await hover(page, 'Acteamo');
    await page.clock.runFor(HOVER_DELAY);
    await takeRuns(page);
    await moveTo(scene, 800);
    await page.mouse.move(0, 0);
    expect(await takeRuns(page)).toEqual(each({ from: 800, to: 800, rate: -3 }));
    await moveTo(scene, 300);
    await hover(page, 'Acteamo');
    await page.clock.runFor(HOVER_DELAY);
    expect(await takeRuns(page)).toEqual(each({ from: 300, to: 300, rate: 1 }));
  });

  test('a cover left before its first frame stays on it', async ({ page }) => {
    // Told to run back from 0, an animation would start from its end.
    const scene = sceneOf(page, 'Acteamo');
    await hover(page, 'Acteamo');
    await page.clock.runFor(HOVER_DELAY);
    await takeRuns(page);
    await page.mouse.move(0, 0);
    expect(await takeRuns(page)).toEqual([]);
    expect(await timesOf(scene)).toEqual([0]);
  });

  test('a touch plays nothing, since a tap opens the link', async ({ page }) => {
    const link = tileOf(page, 'Apunterra').locator('.tile-link');
    await link.evaluate((el) => el.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' })));
    await page.clock.runFor(1_000);
    expect(await takeRuns(page)).toEqual([]);
    await link.evaluate((el) => el.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' })));
    await page.clock.runFor(HOVER_DELAY);
    expect(await takeRuns(page)).toHaveLength(MOTION.apunterra!.length);
  });

  test('a touch leaves a cover the mouse is on alone', async ({ page }) => {
    await hover(page, 'Twind');
    await page.clock.runFor(HOVER_DELAY);
    await moveTo(sceneOf(page, 'Twind'), 800);
    await takeRuns(page);
    const link = tileOf(page, 'Twind').locator('.tile-link');
    await link.evaluate((el) => el.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'touch' })));
    expect(await takeRuns(page)).toEqual([]);
  });

  test('a clicked cover still runs back when the mouse leaves', async ({ page }) => {
    // The click leaves the focus on the link, but it was not the keyboard that reached it.
    const link = tileOf(page, 'Twind').locator('.tile-link');
    await link.evaluate((el) => el.addEventListener('click', (event) => event.preventDefault()));
    await hover(page, 'Twind');
    await page.clock.runFor(HOVER_DELAY);
    await page.mouse.down();
    await page.mouse.up();
    await expect(link).toBeFocused();
    await moveTo(sceneOf(page, 'Twind'), 800);
    await takeRuns(page);
    await page.mouse.move(0, 0);
    expect(await takeRuns(page)).toEqual(MOTION.twind!.map(() => ({ from: 800, to: 800, rate: -3 })));
  });

  test('the keyboard plays a cover when it reaches the link, and runs it back when it goes on', async ({ page }) => {
    const scene = sceneOf(page, 'Lessonberg');
    await tileOf(page, 'Apunterra').locator('.tile-link').focus();
    await page.keyboard.press('Tab');
    await expect(tileOf(page, 'Lessonberg').locator('.tile-link')).toBeFocused();
    await takeRuns(page);
    await finishAll(scene);
    await page.keyboard.press('Tab');
    const back = (await takeRuns(page)).filter((run) => run.rate < 0);
    expect(back).toHaveLength(MOTION.lessonberg!.length);
  });

  test('leaving the window and coming back changes nothing', async ({ page }) => {
    const scene = sceneOf(page, 'Lessonberg');
    await tileOf(page, 'Apunterra').locator('.tile-link').focus();
    await page.keyboard.press('Tab');
    await finishAll(scene);
    await takeRuns(page);
    // The window's events in the browser's order. The link stays the page's active element, and gets its focus back.
    await tileOf(page, 'Lessonberg').locator('.tile-link').evaluate((el) => {
      for (const target of [el, window]) target.dispatchEvent(new FocusEvent('blur'));
      for (const target of [window, el]) target.dispatchEvent(new FocusEvent('focus'));
    });
    await page.clock.runFor(1_000);
    expect(await takeRuns(page)).toEqual([]);
  });
});

// The script loads after the first paint (ADR 3), and by then a visitor can be on a cover.
test.describe('the covers a visitor reaches before their script comes', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  /**
   * A test on a laptop with a mouse and a touch screen. Playwright's `hasTouch` takes the mouse away, and then no cover
   * moves at all, so a browser of its own is told what there is: a coarse pointer and a fine one, the fine one first.
   */
  const testOnTouchLaptop = test.extend({
    context: async ({ playwright, baseURL }, use) => {
      const pointers = 'availablePointerTypes=6,primaryPointerType=4,availableHoverTypes=3,primaryHoverType=2';
      const browser = await playwright.chromium.launch({ args: [`--blink-settings=${pointers}`] });
      await use(await browser.newContext({ baseURL, reducedMotion: 'no-preference' }));
      await browser.close();
    },
  });

  const linkOf = (page: Page, name: string) => tileOf(page, name).locator('.tile-link');
  const each = (id: string, run: Run) => MOTION[id]!.map(() => run);
  let letCome: () => Promise<void>;

  test.beforeEach(async ({ page }) => {
    await holdRuns(page);
    await page.clock.install({ time: 0 });
    letCome = await openBeforeCovers(page, '/');
    await page.clock.pauseAt(60_000);
  });

  test('one the mouse is on plays after the usual pause, and runs back when the mouse leaves', async ({ page }) => {
    await hover(page, 'Twind');
    expect(await linkOf(page, 'Twind').evaluate((link) => link.matches(':hover'))).toBe(true);
    await letCome();
    await page.clock.runFor(HOVER_DELAY - 20);
    expect(await takeRuns(page), 'a mouse passing over plays nothing').toEqual([]);
    await page.clock.runFor(20);
    expect(await takeRuns(page)).toEqual(each('twind', { from: 0, to: 0, rate: 1 }));
    await moveTo(sceneOf(page, 'Twind'), 800);
    await page.mouse.move(0, 0);
    expect(await takeRuns(page)).toEqual(each('twind', { from: 800, to: 800, rate: -3 }));
  });

  test('one the mouse leaves in time plays nothing, though its arrival was told as well', async ({ page }) => {
    // The mouse can be on the link before the browser tells of it, and the script come in between: the pause starts anew.
    await hover(page, 'Twind');
    await letCome();
    await linkOf(page, 'Twind').evaluate((el) => el.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' })));
    await page.clock.runFor(HOVER_DELAY - 20);
    await page.mouse.move(0, 0);
    await page.clock.runFor(1_000);
    expect(await takeRuns(page)).toEqual([]);
  });

  testOnTouchLaptop('one a finger tapped plays nothing until a mouse comes to it', async ({ page }) => {
    const link = linkOf(page, 'Twind');
    await link.evaluate((el) => el.addEventListener('click', (event) => event.preventDefault()));
    await link.scrollIntoViewIfNeeded();
    const { x, y, width, height } = (await link.boundingBox())!;
    const finger = await page.context().newCDPSession(page);
    const touchPoints = [{ x: x + width / 2, y: y + height / 2 }];
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
    await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(link).toBeFocused();
    // The browser keeps a tapped link hovered, though no mouse is on it.
    expect(await link.evaluate((el) => el.matches(':hover'))).toBe(true);
    await letCome();
    await page.clock.runFor(1_000);
    expect(await takeRuns(page)).toEqual([]);

    await page.mouse.move(0, 0);
    await hover(page, 'Twind');
    await page.clock.runFor(HOVER_DELAY);
    expect(await takeRuns(page)).toEqual(each('twind', { from: 0, to: 0, rate: 1 }));
  });

  test('one whose link the keyboard is on plays at once, and runs back when the keyboard goes on', async ({ page }) => {
    await linkOf(page, 'Apunterra').focus();
    await page.keyboard.press('Tab');
    await expect(linkOf(page, 'Lessonberg')).toBeFocused();
    await letCome();
    expect(await takeRuns(page)).toEqual(each('lessonberg', { from: 0, to: 0, rate: 1 }));
    await moveTo(sceneOf(page, 'Lessonberg'), 800);
    await page.keyboard.press('Tab');
    expect((await takeRuns(page)).filter((run) => run.rate < 0)).toEqual(each('lessonberg', { from: 800, to: 800, rate: -3 }));
  });

  test('one whose link a click left focused plays nothing', async ({ page }) => {
    await linkOf(page, 'Twind').evaluate((link) => link.addEventListener('click', (event) => event.preventDefault()));
    await hover(page, 'Twind');
    await page.mouse.down();
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await expect(linkOf(page, 'Twind')).toBeFocused();
    await letCome();
    await page.clock.runFor(1_000);
    expect(await takeRuns(page)).toEqual([]);
  });
});

test.describe('the covers where none can play', () => {
  // Nothing would ever play the start frame on, so the finished picture is there from the start.
  const visitors: Record<string, BrowserContextOptions> = {
    'under reduced motion': { reducedMotion: 'reduce' },
    'on a phone': { reducedMotion: 'no-preference', ...devices['Pixel 7'] },
    'without JavaScript': { reducedMotion: 'no-preference', javaScriptEnabled: false },
  };
  for (const [name, options] of Object.entries(visitors)) {
    test(`show their finished picture ${name}`, async ({ browser }) => {
      const page = await browser.newPage(options);
      await page.goto('/');
      await expect(page.locator('#portfolio .scene')).toHaveCount(cv.projects.length);
      for (const project of cv.projects) expect(await animationsOf(sceneOf(page, project.name)), project.id).toEqual([]);
      await expect(page.locator('.tw-find')).toHaveCSS('opacity', '1');
      await page.close();
    });
  }

  test('keep their own colors when the system forces its palette', async ({ page }) => {
    await page.goto('/');
    for (const project of cv.projects) {
      const scene = sceneOf(page, project.name);
      await page.emulateMedia({ forcedColors: 'none' });
      const drawn = await lookOf(scene);
      await page.emulateMedia({ forcedColors: 'active' });
      expect(await lookOf(scene), project.id).toEqual(drawn);
    }
  });
});

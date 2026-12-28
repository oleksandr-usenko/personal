import { expect, test, type Page } from '@playwright/test';
import { cv } from '../../src/data/cv';
import { twoFrames } from '../helpers/frames';

type Started = { name: string; on: string; pseudo: string | null; iterations: number; endTime: number };

/**
 * Records every animation that starts by itself, with `hold` paused at a time of its run: a finished one leaves
 * `getAnimations()`, and the ring is done before a test could look. The covers' animations wait paused, so they are left
 * out (`home-covers.spec.ts` checks that they wait).
 */
const recordStarts = (page: Page, hold?: { name: string; at: number }) =>
  page.addInitScript((held) => {
    const started: unknown[] = ((window as unknown as { __started: unknown[] }).__started = []);
    addEventListener(
      'animationstart',
      (event) => {
        const animation = document
          .getAnimations()
          .find((a) => a instanceof CSSAnimation && a.animationName === event.animationName) as CSSAnimation | undefined;
        if (!animation || animation.playState === 'paused' || !(animation.timeline instanceof DocumentTimeline)) return;
        const { iterations, endTime } = animation.effect!.getComputedTiming();
        const pseudo = (animation.effect as KeyframeEffect).pseudoElement;
        started.push({ name: event.animationName, on: (event.target as Element).className, pseudo, iterations, endTime });
        if (held && event.animationName === held.name) {
          animation.pause();
          animation.currentTime = held.at;
        }
      },
      true,
    );
  }, hold);
const starts = (page: Page) => page.evaluate(() => (window as unknown as { __started: Started[] }).__started);
const ringStyle = (page: Page) =>
  page.locator('.portrait').evaluate((el) => {
    const { backgroundImage } = getComputedStyle(el, '::before');
    return { drawn: parseFloat(getComputedStyle(el, '::before').getPropertyValue('--portrait-ring')), backgroundImage };
  });

test.describe('what moves by itself', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test("is the portrait's ring, once, and nothing else", async ({ page }) => {
    await recordStarts(page);
    await page.goto('/');
    await expect.poll(() => starts(page)).toHaveLength(1);
    // Past the ring's end, nothing has joined it. WCAG 2.2.2: what starts by itself ends within 5 s.
    await expect.poll(() => page.evaluate(() => performance.now())).toBeGreaterThan(2_500);
    expect(await starts(page)).toEqual([
      { name: 'portrait-ring', on: 'portrait', pseudo: '::before', iterations: 1, endTime: 1_450 },
    ]);
  });

  test('the ring draws, and does not jump', async ({ page }) => {
    // A browser moves a custom property step by step only when @property gives it a type.
    await recordStarts(page, { name: 'portrait-ring', at: 800 });
    await page.goto('/');
    await expect.poll(() => starts(page)).toHaveLength(1);
    const { drawn } = await ringStyle(page);
    expect(drawn).toBeGreaterThan(5);
    expect(drawn).toBeLessThan(355);
  });

  test('the photo lies over the ring, so a browser without masks still shows it', async ({ page }) => {
    await page.goto('/');
    // A mask hides pixels but takes no part in hit testing: what the middle answers is what is painted on top.
    const top = await page.locator('.portrait').evaluate((el) => {
      const box = el.getBoundingClientRect();
      return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)?.className;
    });
    expect(top).toContain('portrait-photo');
  });

  test('a button gives a little when pressed', async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('link', { name: 'Write to me' });
    await button.hover();
    await page.mouse.down();
    await expect.poll(() => button.evaluate((el) => getComputedStyle(el).transform)).toMatch(/^matrix\(0\.975, /);
    await page.mouse.up();
  });
});

test.describe('without motion', () => {
  test('the ring is whole and nothing moves under reduced motion', async ({ browser }) => {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto('/');
    // Transitions are left out: under reduced motion they last 0.01 ms.
    const moving = () => document.getAnimations().filter((animation) => animation instanceof CSSAnimation).length;
    expect(await page.evaluate(moving)).toBe(0);
    const { drawn, backgroundImage } = await ringStyle(page);
    expect(drawn).toBe(360);
    expect(backgroundImage).toContain('conic-gradient');
    await page.close();
  });
});

/** Where the career line and a role's dot are, and how they look. */
const lineAt = (page: Page) =>
  page.locator('.roles').evaluate((roles) => {
    const list = roles.getBoundingClientRect();
    const line = getComputedStyle(roles, '::after');
    const centre = list.left + parseFloat(line.left) + parseFloat(line.width) / 2;
    return {
      centre,
      filled: line.transform === 'none' ? 1 : new DOMMatrix(line.transform).d,
      timelines: document
        .getAnimations()
        .filter((a) => (a as CSSAnimation).animationName === 'roles-grow')
        .map((a) => a.timeline?.constructor.name),
      dots: [...roles.querySelectorAll('.role')].map((role) => {
        const box = role.getBoundingClientRect();
        const dot = getComputedStyle(role, '::before');
        const left = box.left + parseFloat(dot.left);
        const text = [...role.querySelectorAll('.role-meta, .role-body')].map((el) => el.getBoundingClientRect());
        return {
          centre: left + parseFloat(dot.width) / 2,
          color: dot.backgroundColor,
          clear: text.every((t) => t.right <= left || t.left >= left + parseFloat(dot.width)),
        };
      }),
    };
  });

test.describe('the career line in Experience', () => {
  for (const width of [320, 768, 1280]) {
    test(`runs through every role's dot, clear of the text, at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const { centre, dots } = await lineAt(page);
      expect(dots).toHaveLength(cv.experience.length);
      for (const dot of dots) {
        expect(Math.abs(dot.centre - centre)).toBeLessThanOrEqual(0.5);
        expect(dot.clear).toBe(true);
      }
    });
  }

  test('fills as the reader scrolls', async ({ browser }) => {
    const page = await browser.newPage({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } });
    await page.goto('/');
    /** Scrolls so that `part` of the list (0 its top, 1 its end) is at `at` of the window's height. */
    const placeList = async (part: number, at: number) => {
      await page.locator('.roles').evaluate(
        (el, [part, at]) => {
          const box = el.getBoundingClientRect();
          scrollTo({ top: scrollY + box.top + box.height * part! - innerHeight * at!, behavior: 'instant' });
        },
        [part, at],
      );
      await twoFrames(page);
      return lineAt(page);
    };
    const gold = 'rgb(217, 180, 90)';
    const below = await placeList(0, 0.95);
    expect(below.timelines).toEqual(['ViewTimeline']);
    expect(below.filled).toBe(0);
    expect(below.dots[0]!.color).not.toBe(gold);
    const middle = await placeList(0.5, 0.5);
    expect(middle.filled).toBeGreaterThan(0.2);
    expect(middle.filled).toBeLessThan(0.8);
    expect(middle.dots[0]!.color).toBe(gold);
    const above = await placeList(1, 0.2);
    expect(above.filled).toBe(1);
    for (const dot of above.dots) expect(dot.color).toBe(gold);
    await page.close();
  });

  test('shows when the system forces its palette', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/');
    // Forced colors paint every background in the page's own color; a border keeps one that stands out.
    const { line, ground } = await page.locator('.roles').evaluate((roles) => {
      const style = getComputedStyle(roles, '::before');
      return { line: [style.borderLeftStyle, style.borderLeftWidth, style.borderLeftColor], ground: getComputedStyle(document.body).backgroundColor };
    });
    expect(line.slice(0, 2)).toEqual(['solid', '2px']);
    expect(line[2]).not.toBe(ground);
  });

  test('is full under reduced motion', async ({ browser }) => {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto('/');
    const line = await lineAt(page);
    expect(line.filled).toBe(1);
    expect(line.timelines).toEqual([]);
    for (const dot of line.dots) expect(dot.color).toBe('rgb(217, 180, 90)');
    await page.close();
  });
});

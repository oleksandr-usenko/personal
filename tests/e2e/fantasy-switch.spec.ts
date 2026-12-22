import { expect, type Page, test } from '@playwright/test';
import { overlaps } from '../helpers/boxes';

// How `/` and a fantasy page arrive (site spec §7.1): the golden haze when the mode changes, a quick crossfade between
// two tabs, nothing otherwise. The arriving page decides, and marks what it decided on <html> as `data-arrival`.
// `pagereveal` fires after the page's script has run and sometimes after `load`, so every check of it waits.

// Records each view-transition animation's pseudo-element and timing once the transition is ready.
const recordTransitions = (page: Page) =>
  page.addInitScript(() => {
    addEventListener('pagereveal', (event) => {
      (event as Event & { viewTransition?: ViewTransition | null }).viewTransition?.ready.then(
        () => {
          (window as unknown as { __vt: unknown }).__vt = document.getAnimations().map((animation) => {
            const effect = animation.effect as KeyframeEffect;
            const { duration, delay } = effect.getComputedTiming();
            return { pseudo: effect.pseudoElement, duration, delay };
          });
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

const arrival = (page: Page) => page.locator('html');

const modeSwitch = (page: Page) => page.getByRole('navigation', { name: 'Site mode' });

/** Waits until the page has been revealed: one that hasn't may start no transition when it is left. */
const revealed = (page: Page) => expect(arrival(page)).toHaveAttribute('data-arrival', /./);

/** Opens the home page and presses the switch's "Fantasy". */
async function switchToFantasy(page: Page): Promise<void> {
  await page.goto('/');
  await revealed(page);
  await modeSwitch(page).getByRole('link', { name: 'Fantasy', exact: true }).click();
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
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/fantasy/sent');
    await revealed(page);
    await page.getByRole('link', { name: 'Back to the character sheet', exact: true }).click();
    await expect(page).toHaveURL('/fantasy');
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'none');
    // An unhandled rejection is reported a little after the attribute is set.
    await page.waitForLoadState('load');
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)));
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
  test('plays the golden haze into fantasy', async ({ page }) => {
    await recordTransitions(page);
    await switchToFantasy(page);
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-fantasy');
    await expect.poll(() => timingOf(page, '::view-transition-old(root)')).toEqual({ duration: 550, delay: 0 });
    await expect.poll(() => timingOf(page, '::view-transition-new(root)')).toEqual({ duration: 650, delay: 300 });
  });

  test('fades back to formal', async ({ page }) => {
    await recordTransitions(page);
    await switchToFantasy(page);
    await revealed(page);
    await modeSwitch(page).getByRole('link', { name: 'Formal', exact: true }).click();
    await expect(page).toHaveURL('/');
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-formal');
    await expect.poll(() => timingOf(page, '::view-transition-old(root)')).toEqual({ duration: 450, delay: 0 });
    await expect.poll(() => timingOf(page, '::view-transition-new(root)')).toEqual({ duration: 450, delay: 0 });
  });

  test('plays on Back, in the direction travelled', async ({ page }) => {
    await switchToFantasy(page);
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-fantasy');
    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-formal');
  });

  test('holds the switch still between the modes', async ({ page }) => {
    // The switch's own box, then its two links': its height is fixed, so its box alone wouldn't show a link that moved.
    const boxesOn = async (path: string) => {
      await page.goto(path);
      // A late font would move it.
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const parts = [modeSwitch(page), ...(await modeSwitch(page).getByRole('link').all())];
      expect(parts.length, `the switch and its links on ${path}`).toBe(3);
      return Promise.all(parts.map(async (part) => (await part.boundingBox())!));
    };
    for (const [width, height] of [[1280, 800], [320, 640]] as const) {
      await page.setViewportSize({ width, height });
      const inFantasy = await boxesOn('/fantasy');
      const inFormal = await boxesOn('/');
      for (const [part, box] of inFormal.entries()) {
        for (const side of ['x', 'y', 'width', 'height'] as const) {
          const moved = Math.abs(box[side] - inFantasy[part]![side]);
          expect(moved, `${['the switch', 'Formal', 'Fantasy'][part]}: ${side} at ${width}px`).toBeLessThanOrEqual(1);
        }
      }

      const others = await page.locator('.site-header a:not(.mode-switch a)').all();
      expect(others.length).toBeGreaterThan(0);
      for (const link of others) {
        const clear = !overlaps(inFormal[0]!, (await link.boundingBox())!);
        expect(clear, `the switch clear of "${await link.textContent()}" at ${width}px`).toBe(true);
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

  test('switches at once under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await switchToFantasy(page);
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'none');
  });

  test('links the footer to the icon credits', async ({ page }) => {
    await page.goto('/');
    const credits = page.getByRole('contentinfo').getByRole('link', { name: 'Icon credits', exact: true });
    await expect(credits).toHaveAttribute('href', '/fantasy#credits');
    await revealed(page);
    await credits.click();
    await expect(page).toHaveURL('/fantasy#credits');
    await expect(arrival(page)).toHaveAttribute('data-arrival', 'into-fantasy');
    await expect(page.locator('#credits')).toBeInViewport();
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
  });
});

test('opts in on the home page and fantasy pages only', async ({ page }) => {
  const pages: [path: string, optsIn: boolean][] = [
    ['/', true],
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

import { expect, type Page, test } from '@playwright/test';

// How a fantasy page arrives (site spec §7.1): a quick crossfade between two tabs, nothing otherwise. The arriving page
// decides, and marks what it decided on <html> as `data-arrival`. `pagereveal` fires after the page's script has run and
// sometimes after `load`, so every check of it waits.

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

/** Goes from the Character tab to Raids by the tab bar. */
async function openRaids(page: Page): Promise<void> {
  await page.goto('/fantasy');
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

test('opts in on fantasy pages and nowhere else', async ({ page }) => {
  const pages: [path: string, optsIn: boolean][] = [
    ['/fantasy', true],
    ['/fantasy/raids', true],
    ['/fantasy/sent', true],
    ['/fantasy/error?reason=invalid', true],
    ['/', false],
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

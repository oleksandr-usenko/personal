import { expect, test, type Locator } from '@playwright/test';
import { fantasy } from '../../src/data/fantasy';
import { wordsFor } from '../../src/data/words';
import { FANTASY_TABS } from '../../src/lib/fantasy/tabs';
import { LOCALE_INFO, LOCALES, ownsCv } from '../../src/lib/locales';
import { barOf } from '../helpers/bar';
import { inside, overlaps } from '../helpers/boxes';
import { islandsReady } from '../helpers/islands';
import { loadedCount } from '../helpers/pictures';
import { resize, setTextSize } from '../helpers/window';

// A visitor whose browser is set to text twice the usual size, in a narrow window (WCAG 1.4.4, 1.4.10). Media queries in
// rem move with that setting, so the page lays out as in a window half as wide, down to 160 px: nothing may reach past
// either edge, where the right side takes a sideways scroll and the left can't be reached at all.

const PAGES = [
  ...LOCALES.flatMap((locale) => {
    const { home, cv, contactSent, contactError } = LOCALE_INFO[locale];
    return [home, ...(ownsCv(locale) ? [cv] : []), contactSent, `${contactError}?reason=invalid`];
  }),
  '/no-such-page',
  ...FANTASY_TABS.map(({ path }) => path),
  '/fantasy/sent',
  '/fantasy/error?reason=rate_limited',
];

/** Each language's home page. */
const HOMES = LOCALES.map((locale) => [LOCALE_INFO[locale].home, locale] as const);

/** What must keep its words whole: names, headings, labels and links, and the words drawn in a project's cover. */
const NAMES = [
  'h1, h2, h3, dt, header a, .cv-bar a, .topic, .role-meta, .tile-cover',
  '.slot-name, .boss-name, .raid-link, .raid-site, .standing-faction',
].join(', ');

/** The words in `names` that the page shows broken over two lines. */
async function brokenWords(names: Locator): Promise<string[]> {
  return names.evaluateAll((all) =>
    all.flatMap((el) => {
      const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const found: string[] = [];
      for (let node = words.nextNode(); node; node = words.nextNode()) {
        if (!node.parentElement!.checkVisibility() || node.parentElement!.closest('.visually-hidden')) continue;
        for (const { index, 0: word } of node.textContent!.matchAll(/[^\s-]+/g)) {
          const range = document.createRange();
          range.setStart(node, index);
          range.setEnd(node, index + word.length);
          if (new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1) found.push(word);
        }
      }
      return found;
    }),
  );
}

for (const path of PAGES) {
  test(`keeps ${path} inside a narrow window at twice the text size`, async ({ page }) => {
    await setTextSize(page, 32);
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('32px');

    const problems: string[] = [];
    for (const width of [320, 344, 390, 430, 480, 540, 575, 577, 600, 640, 768]) {
      await resize(page, width);
      const { wide, out } = await page.evaluate(() => {
        const edge = document.documentElement.clientWidth;
        const parts = document.querySelectorAll(
          'h1, h2, h3, a, button, input:not([type="radio"]), textarea, summary, dt, dd',
        );
        return {
          wide: document.documentElement.scrollWidth - edge,
          out: [...parts].flatMap((el) => {
            if (el.closest('.honeypot, .visually-hidden, .print-only') || !el.checkVisibility()) return [];
            const { left, right } = el.getBoundingClientRect();
            const name = `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 24)}"`;
            return left < 0 || right > edge + 0.5 ? [`${name} from ${Math.round(left)} to ${Math.round(right)}`] : [];
          }),
        };
      });
      // A long word in the text may break where it doesn't fit; a name or a heading shrinks instead.
      const broken = await brokenWords(page.locator(NAMES));
      problems.push(...broken.map((word) => `${width}px: "${word}" broken in two`));
      if (wide > 0) problems.push(`${width}px: ${wide}px wider than the window`);
      problems.push(...out.map((part) => `${width}px: ${part}`));
    }
    expect(problems).toEqual([]);
  });
}

// The Ukrainian headings that have a size of their own. Linux draws letters wider than Windows does, and a run on one of
// the two can't see the other's. The letters are made wider here, not the window narrower: a heading's size follows the
// window's width, so both would shrink together.
test('leaves 3% of room for the Ukrainian headings at twice the text size', async ({ page }) => {
  await setTextSize(page, 32);
  const { home, contactSent, contactError } = LOCALE_INFO.uk;
  for (const path of [home, contactSent, `${contactError}?reason=invalid`]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await resize(page, 320);
    const headings = page.locator('h1, h2');
    await headings.evaluateAll((all) => {
      for (const heading of all as HTMLElement[]) {
        heading.style.fontSize = `${parseFloat(getComputedStyle(heading).fontSize) * 1.03}px`;
      }
    });
    await expect(headings.first(), path).toHaveAttribute('style', /font-size/);
    expect(await brokenWords(headings), path).toEqual([]);
  }
});

test('hides the skip link whole, until it has focus, at twice the text size', async ({ page }) => {
  await setTextSize(page, 32);
  await page.setViewportSize({ width: 320, height: 800 });
  for (const [path, locale] of [...HOMES, ['/cv', 'en'], ['/fantasy', 'en']] as const) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const skip = page.getByRole('link', { name: wordsFor(locale).layout.skipLink });
    // Its words take two lines there, so it is taller than one line would be.
    const hidden = (await skip.boundingBox())!;
    expect(hidden.y + hidden.height, `the foot of the link on ${path}`).toBeLessThanOrEqual(0);
    await skip.focus();
    const shown = (await skip.boundingBox())!;
    expect(shown.y, `the head of the focused link on ${path}`).toBe(32);
    expect(shown.x + shown.width).toBeLessThanOrEqual(320);
  }
});

test("keeps an item's slot and type whole in its panel at twice the text size", async ({ page }) => {
  await setTextSize(page, 32);
  await page.goto('/fantasy');
  await islandsReady(page);
  await page.evaluate(() => document.fonts.ready);
  await resize(page, 320);
  for (const slot of await page.locator('[data-slot]').all()) {
    const id = (await slot.getAttribute('data-slot'))!;
    await slot.getByRole('button').first().click();
    const kind = slot.locator('.tooltip-kind');
    await expect(kind).toBeVisible();
    expect(await brokenWords(kind), id).toEqual([]);
    await page.keyboard.press('Escape');
  }
});

// An image picked from a srcset by width reports the width `sizes` gave it as its natural one: a frame's inside, whose
// border doesn't grow with the text.
test('asks for a picture as wide as its frame at twice the text size', async ({ page }) => {
  await setTextSize(page, 32);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/fantasy');
  const pictures = page.locator('.item-sheet .slot-icon img');
  await expect.poll(() => loadedCount(pictures)).toBe(fantasy.gear.length);
  const widths = await pictures.evaluateAll((all) =>
    all.map((img) => [Math.round((img as HTMLImageElement).naturalWidth), img.parentElement!.clientWidth]),
  );
  expect(widths).toEqual(fantasy.gear.map(() => [92, 92]));

  // Chromium cuts the fraction off a natural width, so these may be a pixel short.
  const expectFramed = async (picture: Locator, inside: number) => {
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => loadedCount(picture)).toBe(1);
    const [asked, frame] = await picture.evaluate((img) => [(img as HTMLImageElement).naturalWidth, img.parentElement!.clientWidth]);
    expect(frame).toBe(inside);
    expect(Math.abs(asked! - inside)).toBeLessThanOrEqual(1);
  };
  await expectFramed(page.locator('.buff img'), 62);
  await page.goto('/fantasy/mounts');
  const mounts = await page.locator('.item-sheet .slot-icon img').all();
  expect(mounts.length).toBe(3);
  for (const mount of mounts) await expectFramed(mount, 124);
});

for (const path of ['/', '/fantasy']) {
  test(`keeps the form's radio buttons on ${path} round at twice the text size`, async ({ page }) => {
    await setTextSize(page, 32);
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await resize(page, 320);
    const radios = await page.locator('.topic input').all();
    expect(radios.length).toBeGreaterThan(1);
    for (const radio of radios) {
      const { width, height } = (await radio.boundingBox())!;
      expect(width).toBeCloseTo(height, 1);
    }
  });
}

// The home page's links ran under the switch before they took lines of their own. The sheet's never have: it is a guard.
// The switch stands inside the bar's frame, which gives up most of its inset for it in the narrowest window.
for (const [path, locale] of [...HOMES, ['/fantasy', 'en']] as const) {
  test(`keeps the switch on ${path} clear of the links around it at twice the text size`, async ({ page }) => {
    await setTextSize(page, 32);
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const modes = page.getByRole('navigation', { name: wordsFor(locale).header.modeLabel });
    for (const width of [320, 390, 480, 575, 577, 768, 1280]) {
      await resize(page, width);
      const box = (await modes.boundingBox())!;
      expect(inside(box, (await barOf(page).boundingBox())!), `inside the frame at ${width}px`).toBe(true);
      // One of the language codes steps aside in some windows, and has no box there.
      for (const link of await page.locator('header :is(nav:not(.mode-switch) a, header > a):visible').all()) {
        expect(overlaps(box, (await link.boundingBox())!), `${await link.textContent()} at ${width}px`).toBe(false);
      }
    }
  });
}

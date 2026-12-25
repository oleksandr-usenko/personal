import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { NEAR } from '../../src/components/fantasy/tip-place';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import { FANTASY_TABS } from '../../src/lib/fantasy/tabs';
import { inside, overlaps } from '../helpers/boxes';
import { SWEEP } from '../helpers/direct-email';
import { expectExternalLinksOpenInNewTab } from '../helpers/external-links';
import { twoFrames } from '../helpers/frames';
import { islandsReady } from '../helpers/islands';
import { outsideLatin } from '../helpers/latin';
import { PHONE_PATTERN } from '../helpers/phone';
import { isIcon, loadedCount, pictureFacts } from '../helpers/pictures';
import { besidePoint, settled } from '../helpers/tooltips';

// The sheet's other tabs (site spec §7.4): each its own static route, which works without JavaScript, rendered through
// the fantasy layout with the character header, the tab's label as its first heading under the name, and out of search.
// Mounts and pets is a sheet of items like the character tab's, so it hydrates an island, checked once it has.

const PAGES = [
  { label: 'Raids', path: '/fantasy/raids', island: false },
  { label: 'Achievements', path: '/fantasy/achievements', island: false },
  { label: 'Reputation', path: '/fantasy/reputation', island: false },
  { label: 'Mounts and pets', path: '/fantasy/mounts', island: true },
] as const;

/** Opens `path`, failing on anything but a page: a test must never pass on the dev server's 404. */
async function visit(page: Page, path: string): Promise<void> {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(200);
}

const tabBar = (page: Page) => page.getByRole('navigation', { name: 'Character sheet' });

test('links the tabs to their own addresses', async ({ page }) => {
  // The spec's labels, verbatim.
  expect(FANTASY_TABS.map(({ label, path }) => [label, path])).toEqual([
    ['Character', '/fantasy'],
    ['Raids', '/fantasy/raids'],
    ['Achievements', '/fantasy/achievements'],
    ['Reputation', '/fantasy/reputation'],
    ['Mounts and pets', '/fantasy/mounts'],
  ]);
  await visit(page, '/fantasy');
  const links = tabBar(page).getByRole('link');
  await expect(links).toHaveText(FANTASY_TABS.map((tab) => tab.label));
  expect(await links.evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(
    FANTASY_TABS.map((tab) => tab.path),
  );
});

for (const { label, path, island } of PAGES) {
  /** Opens the tab's page, and waits for its island when it has one: before React has hydrated, it does nothing. */
  async function open(page: Page): Promise<void> {
    await visit(page, path);
    if (island) await islandsReady(page);
  }

  test.describe(`the ${label} tab`, () => {
    test.beforeEach(async ({ page }) => {
      await open(page);
    });

    test('is a tab of the character sheet', async ({ page }) => {
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(cv.identity.name);
      await expect(page.locator('main h2').first()).toHaveText(label);
      const current = tabBar(page).getByRole('link', { name: label, exact: true });
      await expect(current).toHaveAttribute('aria-current', 'page');
      await expect(tabBar(page).locator('[aria-current]')).toHaveCount(1);
    });

    test('stays out of search, with its own address', async ({ page }) => {
      await expect(page).toHaveTitle(`${label}, Oleksandr Usenko's character sheet`);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://oleksandr-usenko.com${path}`);
    });

    if (!island) {
      test('ships no island', async ({ page }) => {
        // Each tab works without JavaScript.
        await expect(page.locator('astro-island')).toHaveCount(0);
      });
    }

    test('no horizontal overflow at 320px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });

    test('headings never skip a level', async ({ page }) => {
      const levels = await page
        .locator('h1, h2, h3, h4, h5, h6')
        .evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
      expect(levels[0]).toBe(1);
      for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeLessThanOrEqual(levels[i - 1]! + 1);
    });

    test('has no accessibility violations', async ({ page }) => {
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 800 });
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        expect(results.violations, `at ${width}px`).toEqual([]);
      }
    });

    test('shows no phone number', async ({ page }) => {
      expect(await page.locator('body').innerText()).not.toMatch(PHONE_PATTERN);
    });
  });
}

// The sheet is Oleksandr's own, so nothing on it says "he" or "his"; it borrows no name of the game's maker, and has only
// the characters its fonts draw. The closed list holds every item's text.
for (const path of [...FANTASY_TABS.map((tab) => tab.path), '/fantasy/sent', '/fantasy/error']) {
  test(`keeps to the sheet's own words on ${path}`, async ({ page }) => {
    await visit(page, path);
    const texts = await page.evaluate(() => [
      document.title,
      ...[...document.querySelectorAll('meta[content]')].map((meta) => meta.getAttribute('content')!),
      ...[...document.querySelectorAll('[alt], [aria-label]')].map(
        (el) => el.getAttribute('alt') ?? el.getAttribute('aria-label')!,
      ),
      ...document.body.innerText.split('\n'),
      ...[...document.querySelectorAll('.gear-list li')].map((item) => item.textContent!),
    ]);
    expect(texts.length).toBeGreaterThan(10);
    expect(texts.filter((text) => /\b(he|him|his|himself)\b|the real thing/i.test(text))).toEqual([]);
    expect(texts.filter((text) => /armory|blizzard|warcraft/i.test(text))).toEqual([]);
    expect(outsideLatin(texts.join(''))).toEqual([]);
  });
}

// The sheet is a game character for fun, not a CV in costume (site spec §7), and what introduces each tab says so.
for (const path of ['/fantasy', '/fantasy/achievements', '/fantasy/reputation', '/fantasy/mounts']) {
  test(`introduces ${path} as a game, not as a CV`, async ({ page }) => {
    await visit(page, path);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    const intros = await page.locator('.tab-intro').allTextContents();
    expect(intros).toHaveLength(path === '/fantasy' ? 0 : 1);
    for (const text of [description!, ...intros]) {
      expect(text).not.toMatch(/\bCV\b|\breal\b|accomplishment|language/i);
    }
  });
}

// A panel that ends short of the ones above and below it leaves a ragged edge, which reads as unfinished.
for (const { label, path } of FANTASY_TABS) {
  test(`fills every row of panels to both edges of the column on the ${label} tab`, async ({ page }) => {
    await visit(page, path);
    await page.evaluate(() => document.fonts.ready);
    const problems: string[] = [];
    for (const width of [...SWEEP, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const short = await page.evaluate(() => {
        const column = document.querySelector('#guild-invite')!.getBoundingClientRect();
        // Panels that share any height stand in one row.
        const rows: { names: string[]; left: number; right: number; bottom: number }[] = [];
        const panels = [...document.querySelectorAll('main .panel')].map((el) => ({ el, box: el.getBoundingClientRect() }));
        for (const { el, box } of panels.sort((a, b) => a.box.top - b.box.top)) {
          const row = rows.at(-1);
          const name = el.className;
          if (row === undefined || box.top >= row.bottom) {
            rows.push({ names: [name], left: box.left, right: box.right, bottom: box.bottom });
          } else {
            row.names.push(name);
            row.left = Math.min(row.left, box.left);
            row.right = Math.max(row.right, box.right);
            row.bottom = Math.max(row.bottom, box.bottom);
          }
        }
        return rows
          .filter((row) => Math.abs(row.left - column.left) > 0.5 || Math.abs(row.right - column.right) > 0.5)
          .map((row) => `${row.names.join(' + ')} ends ${Math.round(column.right - row.right)}px short`);
      });
      problems.push(...short.map((row) => `${width}px: ${row}`));
    }
    expect(problems).toEqual([]);
  });
}

// One short word alone on a text's last line looks like a mistake. A word that fills a third of its line doesn't.
for (const { label, path } of FANTASY_TABS) {
  test(`leaves no short word alone under a note on the ${label} tab`, async ({ page }) => {
    await visit(page, path);
    await page.evaluate(() => document.fonts.ready);
    const problems: string[] = [];
    for (const width of [...SWEEP, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const alone = await page.locator('.privacy-note, .boss-fact').evaluateAll((els) =>
        els.flatMap((el) => {
          const text = el.firstChild as Text;
          const words = [...text.data.matchAll(/\S+/g)].map((word) => {
            const range = document.createRange();
            range.setStart(text, word.index);
            range.setEnd(text, word.index + word[0].length);
            return range.getBoundingClientRect();
          });
          const [before, last] = words.slice(-2);
          const alone = last !== undefined && last.top > before!.top + 1 && last.width < el.clientWidth / 3;
          return alone ? [text.data.trim()] : [];
        }),
      );
      problems.push(...alone.map((text) => `${width}px: ${text}`));
    }
    expect(problems).toEqual([]);
  });
}

test('shows each raid with its bosses', async ({ page }) => {
  await visit(page, '/fantasy/raids');
  const names = ['Apunterra', 'Lessonberg', 'Twind', 'Acteamo'];
  await expect(page.locator('main h3')).toHaveText(names);

  // Each boss's milestone shows, in words, whether or not it has a name of its own.
  for (const project of cv.projects) {
    for (const milestone of project.milestones) {
      await expect(page.getByText(milestone.label, { exact: true }), milestone.label).toBeVisible();
    }
  }

  const raid = (name: string) => page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) });
  await expect(raid('Apunterra')).toHaveAttribute('id', 'apunterra');
  await expect(raid('Apunterra').getByText('Down', { exact: true })).toHaveCount(4);
  for (const name of names) {
    await expect(raid(name).getByText('Cleared', { exact: true }), name).toHaveCount(1);
    await expect(raid(name).getByText('Still up', { exact: true }), name).toHaveCount(0);
  }
});

test("links each raid to its product's site", async ({ page }) => {
  await visit(page, '/fantasy/raids');
  for (const project of cv.projects) {
    const link = page.locator(`section#${project.id}`).getByRole('link');
    // As on the home page: the site's name, and the same address.
    await expect(link).toHaveText(`${new URL(project.url).hostname} (opens in a new tab)`);
    await expect(link).toHaveAttribute('href', project.url);
    expect((await link.boundingBox())!.height, project.name).toBeGreaterThanOrEqual(24);
  }
  // The footer's links to other sites follow the same rule.
  await expectExternalLinksOpenInNewTab(page, cv.projects.length + 2);
});

test('shows the achievements', async ({ page }) => {
  await visit(page, '/fantasy/achievements');
  await expect(page.locator('main h3')).toHaveText([
    'It Works on My Machine',
    'Purr Review',
    'Haste Capped',
    'Party of One',
    'Archaeologist',
    'Migratory Season',
    'Friday Night Raid',
    'Dead Center',
    'Silent Reader',
    'Keeper of Tabs',
  ]);
  await expect(page.locator('main h3 + p')).toHaveText(fantasy.achievements.map(({ text }) => text));
});

test('shows each faction with its standing and its note', async ({ page }) => {
  await visit(page, '/fantasy/reputation');
  const rows = page.locator('.reputation').getByRole('listitem');
  await expect(rows).toHaveText(
    fantasy.reputation.map(({ faction, standing, note }) => `${faction}: ${standing} (${note})`),
  );
  // The spoken languages are the CV's (`/`, `/cv`), and no joke here is about them.
  const panel = (await page.locator('.reputation').textContent())!;
  for (const { name, level } of cv.languages) {
    expect(panel).not.toContain(name);
    expect(panel).not.toContain(`(${level})`);
  }
});

test('stands every standing on a line under its faction', async ({ page }) => {
  await visit(page, '/fantasy/reputation');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const rows = await page.locator('.standing').evaluateAll((all) =>
      all.map((row) => {
        const box = (part: string) => row.querySelector(part)!.getBoundingClientRect();
        const [faction, level, bar] = [box('.standing-faction'), box('.standing-level'), box('.bar')];
        return level.top >= faction.bottom - 1 && level.left === faction.left && bar.top >= level.bottom;
      }),
    );
    expect(rows, `at ${width}px`).toEqual(fantasy.reputation.map(() => true));
  }
});

test('keeps the reputation bars short enough to read', async ({ page }) => {
  await visit(page, '/fantasy/reputation');
  const bars = page.locator('.reputation .bar');
  await expect(bars).toHaveCount(fantasy.reputation.length);
  for (const width of [320, 767, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const longest = Math.max(...(await bars.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width))));
    expect(longest, `at ${width}px`).toBeLessThanOrEqual(700);
  }
});

test('fills one step of a reputation bar per rank, and nothing past the last', async ({ page }) => {
  await visit(page, '/fantasy/reputation');
  const bars = page.locator('.reputation .bar');
  // The bar's length decides where rounding falls, so several of them.
  for (const width of [390, 700, 865, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [index, { faction, rank }] of fantasy.reputation.entries()) {
      const shot = (await bars.nth(index).screenshot()).toString('base64');
      /** The runs of gold along the bar's middle, between the marks. */
      const steps = await page.evaluate(async (png) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [image.width, image.height];
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        // Without the frame's two ends, which are gold too.
        const row = context.getImageData(2, Math.floor(image.height / 2), image.width - 4, 1).data;
        const gold = Array.from({ length: image.width - 4 }, (_, x) => row[x * 4]! > 100);
        return gold.filter((lit, x) => lit && !gold[x - 1]).length;
      }, shot);
      expect.soft(steps, `${faction} at ${width}px`).toBe(rank);
    }
  }
});

test('sums up the raids on the character tab', async ({ page }) => {
  await visit(page, '/fantasy');
  const panel = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Raid progress', exact: true }) });
  const statuses = [
    ['Apunterra', 'Cleared'],
    ['Lessonberg', 'Cleared'],
    ['Twind', 'Cleared'],
    ['Acteamo', 'Cleared'],
  ];
  await expect(panel.getByRole('link')).toHaveText(statuses.map(([name]) => name!));
  for (const [name, status] of statuses) {
    // The inner locator of `has` is found inside each list item, so it starts from the page, not the panel.
    const row = panel.getByRole('listitem').filter({ has: page.getByRole('link', { name, exact: true }) });
    await expect(row.getByRole('link')).toHaveAttribute('href', `/fantasy/raids#${name!.toLowerCase()}`);
    await expect(row).toContainText(status!);
  }
});

test('spreads the raids over their panel beside the attributes', async ({ page }) => {
  await visit(page, '/fantasy');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [700, 865, 1024, 1199]) {
    await page.setViewportSize({ width, height: 800 });
    const foot = await page.locator('.raid-progress').evaluate((panel) => {
      const bottom = panel.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(panel).paddingBottom);
      return bottom - [...panel.querySelectorAll('.bar')].at(-1)!.getBoundingClientRect().bottom;
    });
    expect(foot, `the empty height under the last raid at ${width}px`).toBeLessThanOrEqual(5);
  }
});

test("starts the two side panels' first rows at the same height", async ({ page }) => {
  await visit(page, '/fantasy');
  await page.evaluate(() => document.fonts.ready);
  // They stand side by side from 672 to 1199 px.
  for (const width of [700, 865, 1024, 1199]) {
    await page.setViewportSize({ width, height: 800 });
    const attribute = (await page.locator('.attributes dt').first().boundingBox())!;
    const raid = (await page.locator('.raid-progress').getByRole('link').first().boundingBox())!;
    expect(raid.x, `the panels side by side at ${width}px`).toBeGreaterThan(attribute.x + attribute.width);
    expect(Math.abs(raid.y - attribute.y), `the two rows apart at ${width}px`).toBeLessThanOrEqual(1);
  }
});

test.describe('the mounts and pets', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await visit(page, '/fantasy/mounts');
    await islandsReady(page);
  });

  const sheet = (page: Page) => page.locator('.item-sheet');
  const tooltip = (page: Page) => page.locator('.item-sheet .tooltip');

  /** Opens the tooltip of the item named `name` from the keyboard. */
  async function openByName(page: Page, name: string): Promise<Locator> {
    await sheet(page).getByRole('button', { name, exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(tooltip(page)).toBeVisible();
    return tooltip(page);
  }

  test('shows each machine’s specs in its tooltip', async ({ page }) => {
    await expect(sheet(page).getByRole('button')).toHaveCount(6);
    const tower = await openByName(page, 'Armored Tower of 128 Gigabytes, Mount');
    await expect(tower.locator('.real')).toHaveText('Core i9-12900K, RTX 3080, 128 GB of RAM');
    // The ring is the slot's, never the tooltip's.
    await expect(tower.locator('img')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(tooltip(page)).toHaveCount(0);

    for (const [name, real] of [
      ['Professor Whiskerstein', "Lessonberg's mascot"],
      ['Slotly the Sloth', "Apunterra's mascot"],
      ['Orpheus', 'A real cat'],
    ] as const) {
      const tip = await openByName(page, `${name}, Companion pet`);
      await expect(tip, name).toContainText('Companion pet');
      await expect(tip, name).toContainText(real);
      await expect(tip.locator('img'), name).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(tooltip(page)).toHaveCount(0);
    }
  });

  test('pins each tooltip into the middle, clear of the other slots, inside the sheet and the viewport', async ({ page }) => {
    // Four widths, six slots.
    test.slow();
    const grid = page.locator('.item-sheet[data-layout="grid"]');
    const slots = grid.locator('.slot');
    for (const width of [900, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(slots).toHaveCount(6);
      for (let index = 0; index < 6; index++) {
        const slot = slots.nth(index);
        const id = await slot.getAttribute('data-slot');
        const name = `${id} at ${width}px`;
        await slot.scrollIntoViewIfNeeded();
        await slot.locator(':scope > button').click();
        const tip = tooltip(page);
        await expect(tip, name).toHaveAttribute('id', `tip-${id}`);
        await settled(tip);
        expect(await tip.evaluate((el) => getComputedStyle(el).position), name).toBe('absolute');

        // Measured together, after any scroll: boxes are relative to the viewport.
        const others = (await slots.all()).filter((_, other) => other !== index);
        const [box, slotBox, sheetBox, ...otherBoxes] = await Promise.all([
          tip.boundingBox(),
          slot.boundingBox(),
          grid.boundingBox(),
          ...others.map((other) => other.boundingBox()),
        ]);
        expect(box && slotBox && sheetBox, name).toBeTruthy();
        // It opens beside its slot, toward the middle: a slot in the sheet's left half opens to the right.
        const rightward = box!.x >= slotBox!.x + slotBox!.width - 1;
        const leftward = box!.x + box!.width <= slotBox!.x + 1;
        const inLeftHalf = slotBox!.x + slotBox!.width / 2 < sheetBox!.x + sheetBox!.width / 2;
        expect(inLeftHalf ? rightward : leftward, `${name}: toward the middle`).toBe(true);

        // 1. It covers no other slot.
        for (const other of otherBoxes) expect(overlaps(box!, other!), `${name}: over another slot`).toBe(false);
        // 2. It stays inside the sheet, so it covers no link, button, summary or field outside it.
        expect(inside(box!, sheetBox!), `${name}: inside the sheet`).toBe(true);
        // 3. With its slot in view, it is in the viewport too, its top edge included.
        expect(inside(box!, { x: 0, y: 0, width, height: 800 }), `${name}: inside the viewport`).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBeLessThanOrEqual(width);

        await page.keyboard.press('Escape');
        await expect(tooltip(page), name).toHaveCount(0);
      }
    }
  });

  test('stands each hovered card beside the cursor, whole in the window', async ({ page }) => {
    const slots = sheet(page).locator('.slot');
    for (const width of [900, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(slots).toHaveCount(6);
      for (const slot of await slots.all()) {
        const id = await slot.getAttribute('data-slot');
        const name = `${id} at ${width}px`;
        await slot.scrollIntoViewIfNeeded();
        const slotBox = (await slot.boundingBox())!;
        const at = { x: Math.round(slotBox.x + slotBox.width / 2), y: Math.round(slotBox.y + slotBox.height / 2) };
        await page.mouse.move(at.x, at.y);
        const tip = tooltip(page);
        await expect(tip, name).toHaveAttribute('id', `tip-${id}`);
        await twoFrames(page);
        expect(await tip.evaluate((el) => getComputedStyle(el).position), name).toBe('fixed');
        const box = (await tip.boundingBox())!;
        expect(besidePoint(box, at), `${name}: across from the cursor`).toBe(true);
        // The card of a slot between two others is centred on it once pinned, and only then.
        const down = Math.max(box.y - at.y, at.y - (box.y + box.height));
        expect(Math.abs(down - NEAR), `${name}: down from the cursor`).toBeLessThanOrEqual(0.5);
        expect(inside(box, { x: 0, y: 0, width, height: 800 }), `${name}: whole`).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBeLessThanOrEqual(width);
      }
    }
  });

  test('keeps every card in a short window, hovered or pinned', async ({ page }) => {
    const [width, height] = [1366, 500];
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    for (const { id } of fantasy.mounts) {
      const button = sheet(page).locator(`.slot[data-slot="${id}"] > button`);
      for (const block of ['start', 'end'] as const) {
        for (const mode of ['hovered', 'pinned'] as const) {
          const name = `${id} ${mode}, its slot at the window's ${block}`;
          await page.mouse.move(1, 1);
          await button.evaluate((el, at) => el.scrollIntoView({ block: at, behavior: 'instant' }), block);
          if (mode === 'hovered') await button.hover();
          else await button.click();
          const tip = tooltip(page);
          await expect(tip, name).toHaveAttribute('id', `tip-${id}`);
          await settled(tip);
          expect(inside((await tip.boundingBox())!, { x: 0, y: 0, width, height }), name).toBe(true);
          await page.keyboard.press('Escape');
          await expect(tooltip(page), name).toHaveCount(0);
        }
      }
    }
  });

  test('stands a stable’s emblem between the mounts and the pets', async ({ page }) => {
    const emblem = sheet(page).locator('.sheet-model');
    await expect(emblem).toBeVisible();
    // Decoration only: hidden from assistive tech, no words, nothing to focus.
    const picture = emblem.locator('img.stable-emblem');
    await expect(picture).toHaveAttribute('aria-hidden', 'true');
    // Lazy: it loads once it is near the viewport.
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => loadedCount(picture)).toBe(1);
    expect(await pictureFacts(picture)).toMatchObject([
      { alt: '', loading: 'lazy', priority: null, decoding: 'async', widths: [208, 416, 624] },
    ]);
    expect((await emblem.innerText()).trim()).toBe('');
    await expect(emblem.locator('a, button, input, select, textarea, [tabindex]')).toHaveCount(0);

    const box = await emblem.boundingBox();
    expect(box).not.toBeNull();
    for (const mount of fantasy.mounts) {
      const slotBox = await sheet(page).locator(`.slot[data-slot="${mount.id}"]`).boundingBox();
      if (mount.kind === 'mount') expect(slotBox!.x + slotBox!.width, mount.id).toBeLessThanOrEqual(box!.x);
      else expect(slotBox!.x, mount.id).toBeGreaterThanOrEqual(box!.x + box!.width);
    }

    // Below 900 px the slots are a list, and the emblem steps aside.
    await page.setViewportSize({ width: 800, height: 800 });
    await expect(emblem).toBeHidden();
  });

  test("frames the mounts' pictures, loaded once they are near", async ({ page }) => {
    const pictures = sheet(page).locator('.slot-icon img');
    await expect(pictures).toHaveCount(3);
    for (const picture of await pictures.all()) await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => loadedCount(pictures)).toBe(3);
    for (const { box, inside: frame, ...facts } of await pictureFacts(pictures)) {
      expect(facts).toEqual({
        ...{ alt: '', hidden: true, loading: 'lazy', priority: null, decoding: 'async', clipped: true },
        widths: [60, 120, 180],
      });
      expect(frame.slice(2)).toEqual([60, 60]);
      expect(box).toEqual(frame);
    }
  });

  test('shows each pet in a portrait ring', async ({ page }) => {
    const rings = sheet(page).locator('.portrait-ring');
    await expect(rings).toHaveCount(3);
    for (const ring of await rings.all()) {
      await expect(ring).toHaveAttribute('aria-hidden', 'true');
      const box = await ring.boundingBox();
      expect(box).not.toBeNull();
      expect([Math.round(box!.width), Math.round(box!.height)]).toEqual([64, 64]);
    }

    for (const pet of ['whiskerstein', 'slotly', 'orpheus']) {
      const img = sheet(page).locator(`.slot[data-slot="${pet}"] .portrait-ring img`);
      await expect(img, pet).toHaveCount(1);
      // Lazy: it loads once it is near the viewport.
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth), pet).toBeGreaterThan(0);
      await expect(img, pet).toHaveAttribute('alt', '');
    }
  });
});

// Its column is hidden there, and a lazy picture that is never shown is never fetched. Without JavaScript a browser
// ignores `loading="lazy"` and fetches it all the same.
test('never asks for the emblem below 900 px', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => isIcon(request.url()) && asked.push(decodeURIComponent(request.url())));
  await page.setViewportSize({ width: 800, height: 800 });
  await page.goto('/fantasy/mounts', { waitUntil: 'networkidle' });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await twoFrames(page);
  expect(asked.some((url) => url.includes('/tower.webp'))).toBe(true);
  expect(asked.filter((url) => url.includes('/horseshoe.webp'))).toEqual([]);
});

test.describe('the mounts and pets without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('lists every machine without JavaScript', async ({ page }) => {
    await visit(page, '/fantasy/mounts');
    const rings = page.locator('.item-sheet .portrait-ring');
    await expect(rings).toHaveCount(3);
    for (const ring of await rings.all()) await expect(ring).toBeVisible();

    const list = page.locator('details.gear-list');
    await list.getByText('Every item, as a list', { exact: true }).click();
    for (const text of fantasy.mounts.map((entry) => entry.real)) {
      await expect(list.getByText(text), text).toBeVisible();
    }
    await expect(list.getByText('Orpheus', { exact: true })).toBeVisible();
  });
});

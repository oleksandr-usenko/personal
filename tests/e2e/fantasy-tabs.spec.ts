import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { cv } from '../../src/data/cv';
import { FANTASY_TABS } from '../../src/lib/fantasy/tabs';
import { PHONE_PATTERN } from '../helpers/phone';

// The sheet's other tabs (site spec §7.4): each its own static route, which works without JavaScript, rendered through
// the fantasy layout with the character header, the tab's label as its first heading under the name, and out of search.

const PAGES = [
  { label: 'Raids', path: '/fantasy/raids' },
  { label: 'Achievements', path: '/fantasy/achievements' },
  { label: 'Reputation', path: '/fantasy/reputation' },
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
  ]);
  await visit(page, '/fantasy');
  const links = tabBar(page).getByRole('link');
  await expect(links).toHaveText(FANTASY_TABS.map((tab) => tab.label));
  expect(await links.evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(
    FANTASY_TABS.map((tab) => tab.path),
  );
});

for (const { label, path } of PAGES) {
  test.describe(`the ${label} tab`, () => {
    test.beforeEach(async ({ page }) => {
      await visit(page, path);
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

    test('ships no island', async ({ page }) => {
      // Each tab works without JavaScript.
      await expect(page.locator('astro-island')).toHaveCount(0);
    });

    test('no horizontal overflow at 320px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await visit(page, path);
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

test('shows each raid with its bosses', async ({ page }) => {
  await visit(page, '/fantasy/raids');
  const names = ['Apunterra', 'Lessonberg', 'Acteamo', 'Twind'];
  await expect(page.locator('main h3')).toHaveText(names);

  // Each boss's milestone shows, in words, whether or not it has a name of its own.
  for (const project of cv.projects) {
    for (const milestone of project.milestones) {
      await expect(page.getByText(milestone.label, { exact: true }), milestone.label).toBeVisible();
    }
  }

  const raid = (name: string) => page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) });
  await expect(raid('Apunterra')).toHaveAttribute('id', 'apunterra');
  await expect(raid('Apunterra')).toContainText('3/4 bosses');
  await expect(raid('Apunterra').getByText('Still up', { exact: true })).toHaveCount(1);
  await expect(raid('Apunterra').getByText('Down', { exact: true })).toHaveCount(3);
  for (const name of names.slice(1)) {
    await expect(raid(name).getByText('Cleared', { exact: true }), name).toHaveCount(1);
    await expect(raid(name).getByText('Still up', { exact: true }), name).toHaveCount(0);
  }
});

test('shows the achievements', async ({ page }) => {
  await visit(page, '/fantasy/achievements');
  await expect(page.locator('main h3')).toHaveText([
    'Build Time −94%',
    'Led a Party of 8',
    'Two Migrations',
    'Solo Clear',
    'Lighter Pack',
    'Lone Shipwright',
    'Keeper of Records',
    'From Recruit to Raid Leader',
  ]);
});

test('shows each language with its standing and its level', async ({ page }) => {
  await visit(page, '/fantasy/reputation');
  const rows = [
    ['English', 'Revered', 'C1'],
    ['Spanish', 'Honored', 'B1'],
    ['Ukrainian', 'Exalted', 'Native'],
    ['Russian', 'Exalted', 'Native'],
  ];
  for (const [language, standing, level] of rows) {
    const row = page.getByRole('listitem').filter({ has: page.getByText(language!, { exact: true }) });
    await expect(row, language).toHaveCount(1);
    await expect(row, language).toContainText(standing!);
    await expect(row, language).toContainText(`(${level})`);
  }
});

test('sums up the raids on the character tab', async ({ page }) => {
  await visit(page, '/fantasy');
  const panel = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Raid progress', exact: true }) });
  const statuses = [
    ['Apunterra', '3/4 bosses'],
    ['Lessonberg', 'Cleared'],
    ['Acteamo', 'Cleared'],
    ['Twind', 'Cleared'],
  ];
  await expect(panel.getByRole('link')).toHaveText(statuses.map(([name]) => name!));
  for (const [name, status] of statuses) {
    // The inner locator of `has` is found inside each list item, so it starts from the page, not the panel.
    const row = panel.getByRole('listitem').filter({ has: page.getByRole('link', { name, exact: true }) });
    await expect(row.getByRole('link')).toHaveAttribute('href', `/fantasy/raids#${name!.toLowerCase()}`);
    await expect(row).toContainText(status!);
  }
});

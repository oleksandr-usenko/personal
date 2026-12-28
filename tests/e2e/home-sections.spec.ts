import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { cv } from '../../src/data/cv';
import { formatPeriod } from '../../src/lib/format';
import { expectExternalLinksOpenInNewTab } from '../helpers/external-links';

test.describe('home sections', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('header anchors land on their sections', async ({ page }) => {
    for (const id of ['portfolio', 'experience', 'skills']) {
      const href = await page.locator('.site-nav a').filter({ hasText: new RegExp(id, 'i') }).getAttribute('href');
      expect(href).toBe(`/#${id}`);
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
  });

  test('calls the projects Portfolio, in the header too', async ({ page }) => {
    await expect(page.locator('#portfolio > h2')).toHaveText('Portfolio');
    await expect(page.locator('.site-nav a').first()).toHaveText('Portfolio');
    await expect(page.locator('#projects')).toHaveCount(0);
  });

  /** The projects Oleksandr worked on in a job, written out so that a wrong rule in the component shows. */
  const isWork = (project: (typeof cv.projects)[number]) => ['twind', 'acteamo'].includes(project.id);

  test('shows the projects as tiles, his own products first', async ({ page }) => {
    await expect(page.locator('#portfolio h3')).toHaveText(['Apunterra', 'Lessonberg', 'Twind', 'Acteamo']);
    // The intro names the products itself, so it must change when a project is added or renamed.
    for (const project of cv.projects) await expect(page.locator('#portfolio .section-intro')).toContainText(project.name);
    for (const project of cv.projects) {
      const tile = page.locator('#portfolio article').filter({ has: page.getByRole('heading', { name: project.name }) });
      await expect(tile).toContainText(project.role);
      await expect(tile).toContainText(project.product);
      await expect(tile.getByRole('link', { name: new URL(project.url).hostname })).toHaveAttribute('href', project.url);
      for (const tech of project.stack) await expect(tile).toContainText(tech);
      if (isWork(project)) {
        // Experience tells what he did at work, so the tile doesn't tell it again.
        await expect(tile.locator('dt')).toHaveText(['The product']);
        await expect(tile).not.toContainText(project.built);
        await expect(tile.locator('.tile-status')).toHaveCount(0);
      } else {
        await expect(tile.locator('dt')).toHaveText(['The product', 'What I built']);
        await expect(tile).toContainText(project.built);
        await expect(tile).toContainText(project.status!);
      }
    }
  });

  test('sets the tiles in two columns, and in one on a phone', async ({ page }) => {
    const lefts = () =>
      page.locator('#portfolio article').evaluateAll((tiles) => new Set(tiles.map((t) => t.getBoundingClientRect().left)).size);
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(await lefts()).toBe(2);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await lefts()).toBe(1);
  });

  test("links a tile's cover to its product, but not its text, and rings it when the link has focus", async ({ page }) => {
    for (const project of cv.projects) {
      const tile = page.locator('#portfolio article').filter({ has: page.getByRole('heading', { name: project.name }) });
      const cover = tile.locator('.tile-cover');
      await cover.scrollIntoViewIfNeeded();
      const target = await cover.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('a')?.getAttribute('href');
      });
      expect(target, project.id).toBe(project.url);
      const story = tile.locator('.tile-story');
      await story.scrollIntoViewIfNeeded();
      const overText = await story.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return { inStory: el.contains(hit), inLink: hit?.closest('a') !== null };
      });
      expect(overText, project.id).toEqual({ inStory: true, inLink: false });
    }
    const link = page.locator('#portfolio article a').first();
    await link.focus();
    const ring = await link.evaluate((a) => {
      const { outlineStyle, outlineColor } = getComputedStyle(a, '::after');
      return `${outlineStyle} ${outlineColor}`;
    });
    expect(ring).toBe('solid rgb(217, 180, 90)');
  });

  test("shows each job's first four bullets, and keeps the work projects' numbers on the page", async ({ page }) => {
    const roles = page.locator('#experience .role');
    for (const [i, role] of cv.experience.entries()) {
      // Apunterra's tile tells what he built, so its role doesn't tell it again: no list, not an empty one.
      const own = role.company === 'Apunterra';
      await expect(roles.nth(i).locator('.role-bullets')).toHaveCount(own ? 0 : 1);
      await expect(roles.nth(i).locator('.role-bullets li')).toHaveText(own ? [] : role.bullets.slice(0, 4));
      await expect(roles.nth(i).locator('.role-title')).toHaveText(role.title);
      await expect(roles.nth(i).locator('.role-stack')).toHaveText(role.stack.join(', '));
    }
    // The tiles leave out a work project's outcome, so Experience has to carry its numbers.
    const text = await page.locator('#experience').innerText();
    for (const project of cv.projects.filter(isWork)) {
      for (const number of project.outcome.match(/\d+(?:\.\d+)?/g)!) {
        expect(text, `${project.id}: ${number}`).toMatch(new RegExp(`(?<![\\d.])${number.replace('.', '\\.')}(?![\\d]|\\.\\d)`));
      }
    }
  });

  test('lists experience newest first with periods', async ({ page }) => {
    await expect(page.locator('#experience h3')).toHaveText([
      ...['Apunterra', 'CTAIMA', 'Datacave AG', 'Cleveroad', 'Computools'],
    ]);
    for (const role of cv.experience) {
      await expect(page.locator('#experience')).toContainText(formatPeriod(role.start, role.end, 'en'));
    }
    await expect(page.locator('#experience')).toContainText('Aug 2025 – present');
    await expect(page.locator('#experience')).toContainText('Oct 2025 – Oct 2026');
  });

  test('opens links to other sites in a new tab', async ({ page }) => {
    // Each project's site, LinkedIn and GitHub.
    await expectExternalLinksOpenInNewTab(page, cv.projects.length + 2);
  });

  test('shows skill groups, spoken languages and education', async ({ page }) => {
    const skills = page.locator('#skills');
    for (const group of cv.skillGroups) await expect(skills).toContainText(group.label);
    for (const language of cv.languages) {
      await expect(skills).toContainText(language.name);
      await expect(skills).toContainText(language.level);
    }
    await expect(skills).toContainText(cv.education[0].degree);
  });

  test('headings never skip a level', async ({ page }) => {
    const levels = await page.locator('h1, h2, h3').evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeLessThanOrEqual(levels[i - 1] + 1);
  });

  test('has no accessibility violations', async ({ page }) => {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });
});

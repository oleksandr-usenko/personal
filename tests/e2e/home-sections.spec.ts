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
    for (const id of ['projects', 'experience', 'skills']) {
      const href = await page.locator('.site-nav a').filter({ hasText: new RegExp(id, 'i') }).getAttribute('href');
      expect(href).toBe(`/#${id}`);
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
  });

  test('leads with Apunterra and Lessonberg as case studies', async ({ page }) => {
    const headings = page.locator('#projects h3');
    await expect(headings.nth(0)).toHaveText('Apunterra');
    await expect(headings.nth(1)).toHaveText('Lessonberg');
    // The intro names the products itself, so it must change when a project is added or renamed.
    for (const project of cv.projects) await expect(page.locator('#projects .section-intro')).toContainText(project.name);
    for (const project of cv.projects) {
      const article = page.locator('#projects article').filter({ has: page.getByRole('heading', { name: project.name }) });
      await expect(article.locator('dt')).toHaveText(['The product', 'What I built', 'Outcome']);
      await expect(article).toContainText(project.product);
      await expect(article).toContainText(project.built);
      await expect(article).toContainText(project.outcome);
      if (project.status) await expect(article).toContainText(project.status);
      else await expect(article.locator('.case-status')).toHaveCount(0);
      await expect(article.getByRole('link', { name: new URL(project.url).hostname })).toHaveAttribute(
        'href',
        project.url,
      );
      for (const tech of project.stack) await expect(article).toContainText(tech);
    }
  });

  test('lists experience newest first with periods', async ({ page }) => {
    await expect(page.locator('#experience h3')).toHaveText(['CTAIMA', 'Datacave AG', 'Cleveroad', 'Computools']);
    for (const role of cv.experience) {
      await expect(page.locator('#experience')).toContainText(formatPeriod(role.start, role.end));
    }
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

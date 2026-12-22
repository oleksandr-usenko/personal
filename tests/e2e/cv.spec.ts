import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { cv } from '../../src/data/cv';
import { formatPeriod } from '../../src/lib/format';
import { expectExternalLinksOpenInNewTab } from '../helpers/external-links';

const SECTIONS = ['Summary', 'Experience', 'Portfolio', 'Skills', 'Education', 'Languages'];

test.describe('CV page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/cv');
  });

  test('names me and offers the PDF and contact', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oleksandr Usenko');
    await expect(page.getByText(cv.identity.headline)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Download CV (PDF)' })).toHaveAttribute(
      'href',
      '/oleksandr-usenko-cv.pdf',
    );
    await expect(page.getByRole('link', { name: 'Write to me' })).toHaveAttribute('href', '/#contact');
    await expect(page.getByRole('link', { name: 'Back to site' })).toHaveAttribute('href', '/');
  });

  test('shows the facts column', async ({ page }) => {
    const facts = page.getByTestId('cv-facts');
    await expect(facts).toContainText('Available now');
    await expect(facts).toContainText('Full-time roles and B2B contracts');
    await expect(facts).toContainText('Valencia');
    await expect(facts).toContainText(cv.identity.stackLine);
  });

  test('opens links to other sites in a new tab', async ({ page }) => {
    // The site of each project the CV shows.
    await expectExternalLinksOpenInNewTab(page, cv.projects.filter((project) => project.showOnCv).length);
  });

  test('lists the sections in order', async ({ page }) => {
    expect(await page.getByRole('heading', { level: 2 }).allTextContents()).toEqual(SECTIONS);
  });

  test('lists every role in full, newest first', async ({ page }) => {
    const experience = page.locator('#cv-experience');
    expect(await experience.getByRole('heading', { level: 3 }).allTextContents()).toEqual(
      cv.experience.map((role) => role.company),
    );
    for (const role of cv.experience) {
      await expect(experience).toContainText(formatPeriod(role.start, role.end));
      for (const bullet of role.bullets) await expect(experience).toContainText(bullet);
    }
  });

  test('shows only the projects meant for the CV', async ({ page }) => {
    const shown = cv.projects.filter((project) => project.showOnCv);
    expect(shown.map((project) => project.name)).toContain('Lessonberg');
    expect(await page.locator('#cv-portfolio').getByRole('heading', { level: 3 }).allTextContents()).toEqual(
      shown.map((project) => project.name),
    );
    for (const project of shown) {
      for (const bullet of project.cvBullets) await expect(page.locator('#cv-portfolio')).toContainText(bullet);
    }
  });

  test('shows skills, education and languages', async ({ page }) => {
    for (const group of cv.skillGroups) await expect(page.locator('#cv-skills')).toContainText(group.label);
    for (const entry of cv.education) await expect(page.locator('#cv-education')).toContainText(entry.degree);
    for (const language of cv.languages) {
      await expect(page.locator('#cv-languages')).toContainText(`${language.name} ${language.level}`);
    }
  });

  test('never mentions fantasy mode in phase 1', async ({ page }) => {
    await expect(page.locator('body')).not.toContainText(/fantasy/i);
  });

  test('no horizontal overflow at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/cv');
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(320);
  });

  test('prints within the width of an A4 page', async ({ page }) => {
    // A4 minus the 15 mm side margins is 180 mm, 680 px. Wider content makes Chromium shrink the whole PDF to fit.
    await page.setViewportSize({ width: 680, height: 960 });
    await page.emulateMedia({ media: 'print' });
    await page.goto('/cv');
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(680);
  });

  test('has no accessibility violations', async ({ page }) => {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('social image page', () => {
  test('shows the name, headline and availability at 1200×630, out of search', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.goto('/og/home');
    await expect(page.getByText('Oleksandr Usenko', { exact: true })).toBeVisible();
    await expect(page.getByText(cv.identity.headline)).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    const size = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    }));
    expect(size).toEqual({ width: 1200, height: 630 });
  });
});

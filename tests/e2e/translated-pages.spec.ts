import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { drawnInOtherFonts } from '../../scripts/render-guard';
import { cvFor } from '../../src/data/cv-text';
import { wordsFor } from '../../src/data/words';
import { availabilityLine, formatPeriod, openToText, statusText, tierLabel } from '../../src/lib/format';
import { LOCALE_INFO, LOCALES } from '../../src/lib/locales';
import { SITE_URL } from '../../src/lib/site';
import { englishLeftOn } from '../helpers/english-left';
import { expectExternalLinksOpenInNewTab } from '../helpers/external-links';
import { PHONE_PATTERN } from '../helpers/phone';

// Every language's pages but the English ones, which have specs of their own. Every word expected here comes from the
// language's text files, so a new language is covered as soon as it is on the list (translations spec §5).

for (const locale of LOCALES.filter((other) => other !== 'en')) {
  const words = wordsFor(locale);
  const cv = cvFor(locale);
  const info = LOCALE_INFO[locale];
  const { identity } = cv;

  test.describe(`the home page in "${locale}"`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(info.home);
    });

    test('is in its language, with a title, a description, an address and a social image of its own', async ({ page }) => {
      await expect(page.locator('html')).toHaveAttribute('lang', info.lang);
      await expect(page).toHaveTitle(words.meta.home.title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', words.meta.home.description);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE_URL}${info.home}`);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', `${SITE_URL}${info.ogImage}`);
    });

    test('says who this is, what is open and what follows', async ({ page }) => {
      await expect(page.locator('h1')).toHaveText([identity.name]);
      await expect(page.getByText(identity.headline, { exact: true })).toBeVisible();
      await expect(page.getByText(availabilityLine(cv, locale), { exact: true })).toBeVisible();
      await expect(page.locator('h2')).toHaveText([
        words.portfolio.title,
        words.experience.title,
        words.skills.title,
        words.contact.title,
      ]);
    });

    test('keeps every link in its language', async ({ page }) => {
      const sections = [
        ['portfolio', words.header.portfolio],
        ['experience', words.header.experience],
        ['skills', words.header.skills],
        ['contact', words.header.contact],
      ] as const;
      const links = page.getByRole('navigation', { name: words.header.navLabel, exact: true }).getByRole('link');
      await expect(links).toHaveText(sections.map(([, label]) => label));
      for (const [at, [id]] of sections.entries()) {
        await expect(links.nth(at)).toHaveAttribute('href', `${info.home}#${id}`);
        await expect(page.locator(`section#${id}`)).toHaveCount(1);
      }
      await expect(page.getByRole('link', { name: words.hero.write, exact: true })).toHaveAttribute('href', '#contact');
      const download = page.getByRole('link', { name: words.hero.downloadCv, exact: true });
      await expect(download).toHaveAttribute('href', info.pdf);
      await expect(download).toHaveAttribute('download', info.pdfName);
      for (const place of ['header', 'footer']) {
        const link = page.locator(place).getByRole('link', { name: words.header.cv, exact: true });
        await expect(link, `the CV link in the ${place}`).toHaveAttribute('href', info.cv);
      }
      await expect(page.getByRole('link', { name: words.experience.more, exact: true })).toHaveAttribute('href', info.cv);
    });

    test('shows each role with its first four bullets and its period', async ({ page }) => {
      const roles = page.locator('#experience .role');
      await expect(roles).toHaveCount(cv.experience.length);
      for (const [at, role] of cv.experience.entries()) {
        await expect(roles.nth(at).locator('.role-title')).toHaveText(role.title);
        await expect(roles.nth(at).locator('.role-meta p')).toHaveText([
          formatPeriod(role.start, role.end, locale),
          role.location,
        ]);
        await expect(roles.nth(at).locator('.role-bullets li')).toHaveText(role.bullets.slice(0, 4));
      }
    });

    test('shows each project, and what was built only on a side project', async ({ page }) => {
      await expect(page.locator('#portfolio .section-intro')).toHaveText(words.portfolio.intro);
      const tiles = page.locator('#portfolio article');
      await expect(tiles).toHaveCount(cv.projects.length);
      for (const [at, project] of cv.projects.entries()) {
        const tile = tiles.nth(at);
        await expect(tile.getByRole('heading')).toHaveText(project.name);
        await expect(tile.locator('.tile-role')).toHaveText(project.role);
        await expect(tile.locator('.tile-status')).toHaveText(project.work ? [] : [project.status!]);
        const { product, built } = words.portfolio;
        await expect(tile.locator('dt')).toHaveText(project.work ? [product] : [product, built]);
        await expect(tile.locator('dd')).toHaveText(project.work ? [project.product] : [project.product, project.built!]);
        await expect(tile.getByRole('list', { name: words.portfolio.stackLabel(project.name), exact: true })).toBeVisible();
      }
    });

    test('names the skills, the spoken languages and the education', async ({ page }) => {
      const tags = page.getByRole('list', { name: words.hero.skillsLabel, exact: true }).getByRole('listitem');
      await expect(tags).toHaveText(cv.skillTags.map(({ name, tier }) => `${name}, ${tierLabel(tier, locale)}`));
      const skills = page.locator('#skills');
      await expect(skills.locator('dt')).toHaveText(cv.skillGroups.map(({ label }) => label));
      await expect(skills.locator('dd')).toHaveText(cv.skillGroups.map(({ items }) => items.join(', ')));
      await expect(skills.getByRole('heading', { level: 3 })).toHaveText([words.skills.spoken, words.skills.education]);
      await expect(skills.locator('.spoken li')).toHaveText(cv.languages.map(({ name, level }) => `${name} ${level}`));
      for (const { degree, institution, year } of cv.education) {
        await expect(skills.getByText(`${degree}, ${institution}, ${year}`, { exact: true })).toBeVisible();
      }
    });

    test('names the switch in its language, and says that the two modes are English words', async ({ page }) => {
      const modes = page.getByRole('navigation', { name: words.header.modeLabel, exact: true }).getByRole('link');
      await expect(modes).toHaveText(['Formal', 'Fantasy']);
      await expect(modes.nth(0)).toHaveAttribute('href', info.home);
      await expect(modes.nth(1)).toHaveAttribute('href', '/fantasy');
      for (const mode of await modes.all()) await expect(mode).toHaveAttribute('lang', 'en');
    });

    test('has one Person in structured data, with the role in its language and the spoken languages as codes', async ({
      page,
    }) => {
      const blocks = page.locator('script[type="application/ld+json"]');
      await expect(blocks).toHaveCount(1);
      const person = JSON.parse((await blocks.textContent())!);
      expect(person['@type']).toBe('Person');
      expect(person.jobTitle).toBe(identity.role);
      expect(person.knowsLanguage).toHaveLength(cv.languages.length);
      for (const code of person.knowsLanguage) expect(code).toMatch(/^[a-z]{2}$/);
    });
  });

  if (info.ownCv) {
    test.describe(`the CV page in "${locale}"`, () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(info.cv);
      });

      test('is in its language, with a title, a description, an address and a social image of its own', async ({ page }) => {
        await expect(page.locator('html')).toHaveAttribute('lang', info.lang);
        await expect(page).toHaveTitle(words.meta.cv.title);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', words.meta.cv.description);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE_URL}${info.cv}`);
        // The page names no image, so this is the layout's own choice: never the English card.
        await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', `${SITE_URL}${info.ogImage}`);
      });

      test('leads back to its home page, to its form and to its PDF', async ({ page }) => {
        const bar = page.getByRole('navigation', { name: words.cv.navLabel, exact: true });
        const link = (name: string) => bar.getByRole('link', { name, exact: true });
        await expect(link(words.cv.back)).toHaveAttribute('href', info.home);
        await expect(link(words.hero.write)).toHaveAttribute('href', `${info.home}#contact`);
        await expect(link(words.hero.downloadCv)).toHaveAttribute('href', info.pdf);
        await expect(link(words.hero.downloadCv)).toHaveAttribute('download', info.pdfName);
      });

      test('shows the facts column', async ({ page }) => {
        const facts = page.getByTestId('cv-facts');
        const { availability, openTo, basedIn, mainStack } = words.cv.facts;
        const { city, country, timezone, remoteNote } = identity.location;
        await expect(facts.locator('dt')).toHaveText([availability, openTo, basedIn, mainStack]);
        await expect(facts.locator('dd')).toHaveText([
          statusText(cv, locale),
          openToText(cv, locale),
          `${city}, ${country} (${timezone}). ${remoteNote}`,
          identity.stackLine,
        ]);
      });

      test('lists the sections in order', async ({ page }) => {
        const { summary, experience, portfolio, skills, education, languages } = words.cv.sections;
        await expect(page.locator('h2')).toHaveText([summary, experience, portfolio, skills, education, languages]);
      });

      test('tells every role in full, and only the projects meant for the CV', async ({ page }) => {
        await expect(page.locator('#cv-summary p')).toHaveText(identity.summary);
        const roles = page.locator('#cv-experience article');
        await expect(roles).toHaveCount(cv.experience.length);
        for (const [at, role] of cv.experience.entries()) {
          await expect(roles.nth(at).locator('.cv-entry-title')).toHaveText(role.title);
          const period = formatPeriod(role.start, role.end, locale);
          await expect(roles.nth(at).locator('.cv-entry-meta')).toHaveText(`${period}. ${role.location}`);
          await expect(roles.nth(at).locator('li')).toHaveText(role.bullets);
        }
        const shown = cv.projects.filter((project) => project.showOnCv);
        const projects = page.locator('#cv-portfolio article');
        await expect(projects.getByRole('heading')).toHaveText(shown.map(({ name }) => name));
        for (const [at, project] of shown.entries()) {
          await expect(projects.nth(at).locator('.cv-entry-title')).toHaveText(project.role);
          await expect(projects.nth(at).locator('li')).toHaveText(project.cvBullets);
        }
      });

      test('never mentions fantasy mode', async ({ page }) => {
        await expect(page.locator('body')).not.toContainText(/fantas/i);
      });

      test('prints within the width of an A4 page', async ({ page }) => {
        // As cv.spec.ts has it: anything wider than 680 px makes Chromium shrink the whole PDF to fit.
        await page.setViewportSize({ width: 680, height: 960 });
        await page.emulateMedia({ media: 'print' });
        await page.goto(info.cv);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(680);
      });
    });
  }

  const pages = [
    { path: info.home, english: '/', links: cv.projects.length + 2 },
    ...(info.ownCv ? [{ path: info.cv, english: '/cv', links: cv.projects.filter((p) => p.showOnCv).length }] : []),
  ];
  for (const { path, english, links } of pages) {
    test.describe(`${path}, all of it`, () => {
      test('says nothing in English', async ({ page }) => {
        await page.goto(path);
        expect(await englishLeftOn(page, locale)).toEqual([]);
        // What finds nothing here has to find the English where there is some.
        await page.goto(english);
        const { layout, meta, hero, skills } = wordsFor('en');
        const { title, description } = english === '/' ? meta.home : meta.cv;
        const found = await englishLeftOn(page, locale);
        expect(found).toEqual(
          expect.arrayContaining([cvFor('en').identity.headline, layout.skipLink, title, description, hero.write]),
        );
        expect(found, 'a single word').toContain(skills.education);
        if (english === '/') expect(found, 'an accessible name').toContain(hero.skillsLabel);
      });

      test('is drawn in its own fonts', async ({ page }) => {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        expect(await drawnInOtherFonts(page)).toEqual([]);
      });

      test('holds no phone number, and no email address in its HTML', async ({ page, request }) => {
        const html = await (await request.get(path)).text();
        expect(html).not.toContain(identity.email);
        expect(html).toContain(identity.email.replace('@', ` ${words.links.emailAt} `));
        await page.goto(path);
        expect(await page.locator('body').innerText()).not.toMatch(PHONE_PATTERN);
      });

      test('opens links to other sites in a new tab', async ({ page }) => {
        await page.goto(path);
        await expectExternalLinksOpenInNewTab(page, links, words.links.newTab);
      });

      test('never skips a heading level', async ({ page }) => {
        await page.goto(path);
        const levels = await page.locator('h1, h2, h3').evaluateAll((all) => all.map((el) => Number(el.tagName[1])));
        expect(levels[0]).toBe(1);
        for (let at = 1; at < levels.length; at++) expect(levels[at]).toBeLessThanOrEqual(levels[at - 1]! + 1);
      });

      test('has no sideways scroll at 320px', async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      });

      test('has no accessibility violations', async ({ page }) => {
        await page.goto(path);
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        expect(results.violations).toEqual([]);
      });
    });
  }
}

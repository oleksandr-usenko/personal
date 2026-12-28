import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { drawnInOtherFonts } from '../../scripts/render-guard';
import { cv as data } from '../../src/data/cv';
import { cvFor, homeCvFor } from '../../src/data/cv-text';
import { cvWordsFor, wordsFor } from '../../src/data/words';
import { contactAction, sentMessage } from '../../src/lib/contact/forms';
import { availabilityLine, formatPeriod, openToText, statusText, tierLabel } from '../../src/lib/format';
import { LOCALE_INFO, LOCALES, ownsCv } from '../../src/lib/locales';
import { SITE_URL } from '../../src/lib/site';
import { alternatesOn } from '../helpers/alternates';
import { cvName } from '../helpers/bar';
import { englishLeftOn } from '../helpers/english-left';
import { expectExternalLinksOpenInNewTab } from '../helpers/external-links';
import { homeReady } from '../helpers/late';
import { PHONE_PATTERN } from '../helpers/phone';

// Every language's pages but the English ones, which have specs of their own. Every word expected here comes from the
// language's text files, so a new language is covered as soon as it is on the list (translations spec §5).

for (const locale of LOCALES.filter((other) => other !== 'en')) {
  const words = wordsFor(locale);
  const cv = homeCvFor(locale);
  const info = LOCALE_INFO[locale];
  const { identity } = cv;
  const { contact } = words;
  /** The address of this language's form, which a test that stubs the endpoint's answer matches whole. */
  const endpoint = `**${contactAction('site', locale)}`;

  const contactForm = (page: Page) => page.locator('#contact form');
  const status = (page: Page) => page.locator('#contact [role="status"]');
  const submit = (page: Page) => contactForm(page).getByRole('button', { name: contact.submit, exact: true });

  async function fillValid(page: Page): Promise<void> {
    const form = contactForm(page);
    await form.getByLabel(contact.fields.name, { exact: true }).fill('Ada Lovelace');
    await form.getByLabel(contact.fields.email, { exact: true }).fill('ada@example.test');
    await form.getByLabel(contact.fields.topics['b2b-contract'], { exact: true }).check();
    await form.getByLabel(contact.fields.message, { exact: true }).fill('We have a senior frontend role for you.');
  }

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
        const link = page.locator(place).getByRole('link', { name: cvName(locale) });
        await expect(link, `the CV link in the ${place}`).toHaveAttribute('href', info.cv);
      }
      await expect(page.getByRole('link', { name: words.experience.more, exact: true })).toHaveAttribute('href', info.cv);
    });

    test('shows each role with its period, and each job with its first four bullets', async ({ page }) => {
      const roles = page.locator('#experience .role');
      await expect(roles).toHaveCount(cv.experience.length);
      for (const [at, role] of cv.experience.entries()) {
        await expect(roles.nth(at).locator('.role-title')).toHaveText(role.title);
        await expect(roles.nth(at).locator('.role-meta p')).toHaveText([
          formatPeriod(role.start, role.end, locale),
          role.location,
        ]);
        await expect(roles.nth(at).locator('.role-bullets li')).toHaveText(
          role.company === 'Apunterra' ? [] : role.bullets.slice(0, 4),
        );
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
      const known = cv.skillTags.filter(({ tier }) => tier !== 'working').map(({ name }) => name);
      expect(person.knowsAbout).toEqual(known);
      expect(person.knowsLanguage).toHaveLength(cv.languages.length);
      for (const code of person.knowsLanguage) expect(code).toMatch(/^[a-z]{2}$/);
    });
  });

  test.describe(`the contact form in "${locale}"`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(info.home);
      await homeReady(page);
    });

    test('is sent in place, in its language', async ({ page }) => {
      await expect(contactForm(page)).toHaveAttribute('action', contactAction('site', locale));
      const before = page.url();
      const request = page.waitForRequest(endpoint);
      await fillValid(page);
      await submit(page).click();
      expect((await request).method()).toBe('POST');
      await expect(status(page)).toHaveText(sentMessage('site', locale));
      await expect(contactForm(page)).toBeHidden();
      expect(page.url()).toBe(before);
    });

    test('says that it is sending, until the answer comes', async ({ page }) => {
      const looked = Promise.withResolvers<void>();
      await page.route(endpoint, async (route) => {
        await looked.promise;
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      });
      await fillValid(page);
      await submit(page).click();
      // Soft, so that the answer is let go and the test ends either way.
      const sending = contactForm(page).getByRole('button', { name: contact.sending, exact: true });
      await expect.soft(sending).toBeDisabled();
      looked.resolve();
      await expect(status(page)).toHaveText(sentMessage('site', locale));
    });

    test('says what went wrong in its language, with the email address', async ({ page }) => {
      let answer = { status: 429, contentType: 'application/json', body: '{"ok":false,"error":"rate_limited"}' };
      await page.route(endpoint, (route) => route.fulfill(answer));
      await fillValid(page);
      const mail = status(page).locator(`a[href="mailto:${identity.email}"]`);

      await submit(page).click();
      await expect(status(page)).toHaveText(`${contact.errors.rate_limited} ${identity.email}`);
      await expect(mail).toBeVisible();

      answer = { status: 502, contentType: 'application/json', body: '{"ok":false,"error":"send_failed"}' };
      await submit(page).click();
      await expect(status(page)).toHaveText(`${contact.errors.send_failed} ${identity.email}`);

      answer = { status: 500, contentType: 'text/html', body: '<html>boom</html>' };
      await submit(page).click();
      await expect(status(page)).toHaveText(`${contact.errors.generic} ${identity.email}`);
      await expect(mail).toBeVisible();
    });

    test('is told by the endpoint what was wrong with each field, in its language', async ({ page }) => {
      const answer = await page.request.post(contactAction('site', locale), {
        headers: { accept: 'application/json' },
        form: { name: '', email: 'x', topic: 'full-time', message: 'short', website: '' },
      });
      expect(answer.status()).toBe(422);
      const { name, email, messageShort } = contact.invalid;
      expect(await answer.json()).toEqual({
        ok: false,
        error: 'invalid',
        fields: { name, email, message: messageShort },
      });
    });
  });

  test.describe(`the contact form in "${locale}", without JavaScript`, () => {
    test.use({ javaScriptEnabled: false });

    test('lands on a page of its language', async ({ page }) => {
      await page.goto(info.home);
      await fillValid(page);
      await submit(page).click();
      await expect(page).toHaveURL(info.contactSent);
      await expect(page.locator('html')).toHaveAttribute('lang', info.lang);
      await expect(page.locator('h1')).toHaveText(contact.sentTitle);
      const main = page.getByRole('main');
      await expect(main.getByText(contact.sentDetail, { exact: true })).toBeVisible();
      await expect(main.getByRole('link', { name: words.result.backHome, exact: true })).toHaveAttribute('href', info.home);
    });
  });

  test.describe(`the contact result pages in "${locale}"`, () => {
    test('say why a message was not sent, and lead back to the form', async ({ page }) => {
      const main = page.getByRole('main');
      for (const [reason, line] of [
        ['rate_limited', contact.errors.rate_limited],
        ['send_failed', contact.errors.send_failed],
        ['invalid', contact.errors.invalid],
        ['nonsense', contact.errors.generic],
      ] as const) {
        await page.goto(`${info.contactError}?reason=${reason}`);
        await expect(page.locator('html')).toHaveAttribute('lang', info.lang);
        await expect(page).toHaveTitle(words.meta.notSent.title);
        await expect(page.locator('h1')).toHaveText(contact.notSentTitle);
        await expect(main.getByText(line), reason).toBeVisible();
        await expect(main.locator(`a[href="mailto:${identity.email}"]`)).toBeVisible();
        const back = main.getByRole('link', { name: words.result.backToForm, exact: true });
        await expect(back).toHaveAttribute('href', `${info.home}#contact`);
      }
    });

    for (const path of [info.contactSent, `${info.contactError}?reason=invalid`]) {
      test(`${path} stays out of search, under the plain header`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
        await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', info.ogLocale);
        expect(await alternatesOn(page)).toEqual([]);
        const header = page.locator('header');
        await expect(header.locator('nav a')).toHaveText([
          words.header.portfolio,
          words.header.experience,
          words.header.skills,
          words.header.contact,
        ]);
        const hrefs = await header.locator('a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
        const sections = ['portfolio', 'experience', 'skills', 'contact'].map((id) => `${info.home}#${id}`);
        expect(hrefs).toEqual([...sections, info.cv]);
        await expect(page.locator('.mode-switch')).toHaveCount(0);
      });

      test(`${path} says nothing in English`, async ({ page }) => {
        await page.goto(path);
        expect(await englishLeftOn(page, locale)).toEqual([]);
        // The same page in English, where the words this looks for are.
        await page.goto(path.replace(info.home, ''));
        const { meta, contact: english } = wordsFor('en');
        const [title, heading] =
          path === info.contactSent
            ? [meta.sent.title, english.sentTitle]
            : [meta.notSent.title, english.notSentTitle];
        expect(await englishLeftOn(page, locale)).toEqual(expect.arrayContaining([title, heading]));
      });

      test(`${path} has no accessibility violations`, async ({ page }) => {
        await page.goto(path);
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        expect(results.violations).toEqual([]);
      });
    }
  });

  test.describe(`the social image's page in "${locale}"`, () => {
    test('says nothing in English', async ({ page }) => {
      await page.goto(info.ogPage);
      expect(await englishLeftOn(page, locale)).toEqual([]);
      // The English card, where the words this looks for are.
      await page.goto(LOCALE_INFO.en.ogPage);
      const english = cvFor('en');
      const found = await englishLeftOn(page, locale);
      expect(found).toEqual(expect.arrayContaining([english.identity.headline, availabilityLine(english, 'en')]));
    });
  });

  if (ownsCv(locale)) {
    test.describe(`the CV page in "${locale}"`, () => {
      const words = cvWordsFor(locale);
      const cv = cvFor(locale);
      const { identity } = cv;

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

      test("prints the site's address, which leads to its home page", async ({ page }) => {
        await page.emulateMedia({ media: 'print' });
        const link = page.locator('.cv-contact').getByRole('link', { name: 'oleksandr-usenko.com', exact: true });
        await expect(link).toHaveAttribute('href', `${SITE_URL}${info.home}`);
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
          const status = cv.projects.find(({ id }) => id === role.project)?.status;
          await expect(roles.nth(at).locator('.cv-entry-meta')).toHaveText([
            `${period}. ${role.location}`,
            ...(status === undefined ? [] : [status]),
          ]);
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
    { path: info.home, englishPath: '/', links: cv.projects.length + 2 },
    // The site of each project the CV shows, in Portfolio or as a role: every side project's.
    ...(ownsCv(locale) ? [{ path: info.cv, englishPath: '/cv', links: cv.projects.filter((p) => !p.work).length }] : []),
  ];
  for (const { path, englishPath, links } of pages) {
    test.describe(`${path}, all of it`, () => {
      test('names its language, and the same pages as its English page does', async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', info.ogLocale);
        const named = await alternatesOn(page);
        expect(named).toContainEqual({ hreflang: info.lang, href: `${SITE_URL}${path}` });
        await page.goto(englishPath);
        expect(await alternatesOn(page)).toEqual(named);
      });

      test('says nothing in English', async ({ page }) => {
        await page.goto(path);
        expect(await englishLeftOn(page, locale)).toEqual([]);
        // What finds nothing here has to find the English where there is some. No page holds any in a script alone.
        const { layout, meta, hero, skills, contact: english } = cvWordsFor('en');
        await page.addScriptTag({ type: 'text/plain', content: `button.textContent = '${english.sending}';` });
        expect(await englishLeftOn(page, locale), 'an inline script').toEqual([english.sending]);
        await page.goto(englishPath);
        const { title, description } = englishPath === '/' ? meta.home : meta.cv;
        const found = await englishLeftOn(page, locale);
        expect(found).toEqual(
          expect.arrayContaining([cvFor('en').identity.headline, layout.skipLink, title, description, hero.write]),
        );
        expect(found, 'a single word').toContain(skills.education);
        if (englishPath === '/') {
          expect(found, 'an accessible name').toContain(hero.skillsLabel);
          expect(found, "a picture's description").toContain(hero.portraitAlt(homeCvFor('en').identity.name));
          expect(found, 'a short label').toContain('Practices');
          expect(found, "a data attribute, which only the form's script reads").toContain(english.errors.generic);
        }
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

// Only Ukrainian writes the name in other letters, so this tries its text on pages of its own.
test.describe('what looks for English on a page', () => {
  const { name } = data.identity;
  const alternateName = homeCvFor('uk').identity.name;
  const found = async (page: Page, body: string) => {
    await page.setContent(`<title>${alternateName}</title><h1>${alternateName}</h1>${body}`);
    return englishLeftOn(page, 'uk');
  };
  const person = (facts: object) => `<script type="application/ld+json">${JSON.stringify(facts)}</script>`;

  test("takes the data's name for the structured data's own", async ({ page }) => {
    expect(await found(page, person({ '@type': 'Person', name, alternateName }))).toEqual([]);
  });

  test('finds it everywhere else, and any other English in the structured data', async ({ page }) => {
    expect(await found(page, person({ name, alternateName: name })), 'another value of it').toEqual([name]);
    expect(await found(page, person({ name, knowsAbout: ['Practices'] })), 'a label').toEqual(['Practices']);
    expect(await found(page, person({ name: 'Practices' })), 'a name that is not the data\'s').toEqual(['Practices']);
    expect(await found(page, `<script type="text/plain">{"name":"${name}"}</script>`), 'another script').toEqual([name]);
    expect(await found(page, `${person({ name })}<p>${name}</p>`), 'the page').toEqual([name]);
  });
});

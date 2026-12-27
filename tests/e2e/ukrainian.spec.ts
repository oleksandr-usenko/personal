import { expect, type Page, test } from '@playwright/test';
import { drawnInOtherFonts } from '../../scripts/render-guard';
import { homeCvFor } from '../../src/data/cv-text';
import { statusWords } from '../../src/lib/contact/forms';
import { LOCALE_INFO } from '../../src/lib/locales';
import { pageErrors, revealed, settled } from '../helpers/arrival';
import { cvName } from '../helpers/bar';
import { fontsDrawing, shapesTyped, webFontsOf } from '../helpers/fonts';
import { latinRuns } from '../helpers/latin';
import { homeReady } from '../helpers/late';
import { rulesFor } from '../helpers/text-rules';

// What only the Ukrainian pages have to get right: another alphabet, fonts of their own, and an English CV that says it is
// one. All that holds in every language, the form and its result pages included, is in `translated-pages.spec.ts`.

const { home, contactSent, contactError, ogPage } = LOCALE_INFO.uk;
const RESULTS = [contactSent, `${contactError}?reason=invalid`];
const NAME = 'Олександр Усенко';

const modeSwitch = (page: Page) => page.locator('.mode-switch');

/** What a page shows, says or hands its scripts in words. The covers' drawings aren't read: theirs stay in English. */
async function wordsOn(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    for (const cover of document.querySelectorAll<HTMLElement>('.tile-cover')) cover.remove();
    const words = [document.title, ...document.body.innerText.split('\n')];
    // Marks for a test or a password manager: no words. Nor is "true", which a mark without a value reads as.
    const MARKS = ['testid', 'formType'];
    for (const element of document.body.querySelectorAll<HTMLElement>(':not(script, style)')) {
      for (const name of ['aria-label', 'alt', 'title', 'placeholder']) words.push(element.getAttribute(name) ?? '');
      for (const [name, value] of Object.entries(element.dataset)) if (!MARKS.includes(name)) words.push(value ?? '');
    }
    return words.filter((word) => !['', 'true'].includes(word.trim()));
  });
}

test.describe('the Ukrainian pages', () => {
  test('write the name in Ukrainian from the title to the footer, declined where a sentence needs it', async ({ page }) => {
    await page.goto(home);
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'uk_UA');
    await expect(page).toHaveTitle(new RegExp(`^${NAME}, `));
    await expect(page.locator('h1')).toHaveText(NAME);
    await expect(page.locator('.portrait img')).toHaveAttribute('alt', 'Портрет Олександра Усенка');
    await expect(page.getByRole('contentinfo').locator('p')).toHaveText(new RegExp(`^© \\d{4} ${NAME}$`));
  });

  test("don't leave the headline's last word alone on a line of a wide window", async ({ page }) => {
    await page.goto(home);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const onLastLine = await page.locator('.hero-headline').evaluate((headline) => {
      const text = headline.firstChild as Text;
      const tops = [...text.data.matchAll(/\S+/g)].map(({ index, 0: word }) => {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        return range.getBoundingClientRect().top;
      });
      return tops.filter((top) => top === tops.at(-1)).length;
    });
    expect(onLastLine).toBeGreaterThan(1);
  });

  // Search engines know one person by one name; this page adds how it writes it.
  test('give search engines the name in both alphabets, and no other page does', async ({ page }) => {
    const personOn = async (path: string) => {
      await page.goto(path);
      return JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    };
    expect(await personOn(home)).toMatchObject({ name: 'Oleksandr Usenko', alternateName: NAME });
    for (const path of ['/', '/es']) {
      const person = await personOn(path);
      expect(person.name, path).toBe('Oleksandr Usenko');
      expect(person, path).not.toHaveProperty('alternateName');
    }
  });

  for (const path of [home, ...RESULTS]) {
    test(`have Latin letters only in a name or a word on the list, on ${path}`, async ({ page }) => {
      const { identity, experience, projects, skillTags, skillGroups, languages } = homeCvFor('uk');
      const names = [
        ...experience.flatMap(({ company, companyNote = '', stack }) => [company, companyNote, ...stack]),
        ...projects.flatMap(({ name, url, stack }) => [name, new URL(url).hostname, ...stack]),
        ...skillTags.map(({ name }) => name),
        ...skillGroups.flatMap(({ items }) => items),
        ...languages.map(({ level }) => level),
        // The footer's links, and the codes in the bar.
        ...[identity.email, 'LinkedIn', 'GitHub', ...Object.values(LOCALE_INFO).map(({ code }) => code)],
      ];
      const allowed = new Set([...names, ...rulesFor('uk').latinAllowed!].flatMap(latinRuns));

      await page.goto(path);
      const words = await wordsOn(page);
      expect(words.length).toBeGreaterThan(10);
      // What the form's script says is only in data attributes: this shows that they are read.
      if (path === home) expect(words).toEqual(expect.arrayContaining(Object.values(statusWords('site', 'uk'))));
      expect(words.flatMap(latinRuns).filter((run) => !allowed.has(run))).toEqual([]);
    });
  }

  test('say of every link to the CV that it is in English', async ({ page }) => {
    for (const [path, atLeast] of [[home, 4], ...RESULTS.map((result) => [result, 2] as const)] as const) {
      await page.goto(path);
      const links = await page.locator('a[href="/cv"], a[href$=".pdf"]').all();
      expect(links.length, path).toBeGreaterThanOrEqual(atLeast);
      for (const link of links) {
        await expect(link, path).toHaveAttribute('hreflang', 'en');
        await expect(link, path).toHaveAccessibleName(/англійською/);
      }
    }
  });

  test('are left for the sheet and come back from it, and the sheet leads to the English CV', async ({ page }) => {
    await page.goto(home);
    await revealed(page);
    await modeSwitch(page).getByRole('link', { name: 'Fantasy', exact: true }).click();
    await expect(page).toHaveURL('/fantasy');
    const cv = page.getByRole('contentinfo').getByRole('link', { name: 'CV', exact: true });
    await expect(cv).toHaveAttribute('href', '/cv');
    await revealed(page);
    await modeSwitch(page).getByRole('link', { name: 'Formal', exact: true }).click();
    await expect(page).toHaveURL(home);
  });

  test("bring fonts of their own, not the other pages', and load early what the first screen is set in", async ({
    page,
  }) => {
    for (const path of [home, ...RESULTS]) {
      await page.goto(path);
      expect(await webFontsOf(page), path).toEqual([
        { face: 'Cormorant Garamond 600', preloaded: true },
        { face: 'Fixel Text 400', preloaded: true },
        { face: 'Fixel Text 500', preloaded: false },
        { face: 'Fixel Text 600', preloaded: true },
        // The ten letters of the Formal | Fantasy switch.
        { face: 'Karla 600', preloaded: false },
      ]);
      await page.evaluate(() => document.fonts.ready.then(() => true));
      // A file may name its weight too.
      for (const font of await fontsDrawing(page, 'h1')) expect(font, path).toMatch(/^Cormorant Garamond\b/);
      for (const font of await fontsDrawing(page, '.site-nav a, .site-footer p')) expect(font, path).toMatch(/^Fixel Text\b/);
    }
  });

  for (const path of [home, ...RESULTS, ogPage]) {
    test(`draw every glyph in a font of the page, on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
      if (path === home) {
        // What a visitor may type and the text itself lacks: both apostrophes, "№", the letters of a line in Russian.
        await homeReady(page);
        await page.locator('#contact textarea').fill('Ґґ Єє Її ’ ʼ «» № 5 € Ёё Ъъ Ыы Ээ');
      }
      await page.evaluate(() => document.fonts.ready.then(() => true));
      expect(await drawnInOtherFonts(page)).toEqual([]);
    });
  }
});

// Fixel as its makers ship it draws a few words as a trident or a logo, and "->" as an arrow. A visitor would see a drawing
// in the form in place of what they typed.
test('the form shows the letters a visitor types, never a drawing in their place', async ({ page }) => {
  const DRAWN = [
    ...['->', '<-', '/|\\', '\\|/', 'Trident', 'trident', 'TRIDENT', 'Tryzub', 'tryzub', 'TRYZUB', 'ТРИЗУБ'],
    ...['UkraineSign', 'ukrainesign', 'MacPawlogo', 'macpawlogo', 'MACPAWLOGO', 'MPawlogo', 'MPlogo'],
  ];
  await page.goto(home);
  await homeReady(page);
  const message = page.locator('#contact textarea');
  for (const weight of [400, 500, 600]) {
    await message.evaluate((field, value) => (field.style.fontWeight = String(value)), weight);
    const shapes = async (text: string) => {
      await message.fill(text);
      return shapesTyped(page);
    };
    // Letters that touch are drawn as one still. No fallback font joins "її", so this waits for the page's own as well.
    await expect.poll(() => shapes('її'), `"її" at weight ${weight}`).toBe(1);
    for (const joined of ['fi', 'fl', 'ff']) expect(await shapes(joined), `"${joined}" at weight ${weight}`).toBe(1);
    const wrong: string[] = [];
    for (const text of DRAWN) {
      const count = await shapes(text);
      if (count !== text.length) wrong.push(`"${text}" in ${count}`);
    }
    expect(wrong, `at weight ${weight}`).toEqual([]);
  }
});

test.describe('the English CV, which the Ukrainian pages lead to', () => {
  const back = (page: Page) => page.locator('.cv-back');
  const write = (page: Page) => page.locator('.cv-button');

  async function expectEnglish(page: Page, when: string): Promise<void> {
    await expect(back(page), when).toHaveAttribute('href', '/');
    await expect(write(page), when).toHaveAttribute('href', '/#contact');
  }

  test('leads back to the page a visitor came from, and to its form', async ({ page }) => {
    const errors = pageErrors(page);
    await page.goto(home);
    await page.getByRole('banner').getByRole('link', { name: cvName('uk') }).click();
    await expect(page).toHaveURL('/cv');
    await expect(back(page)).toHaveAttribute('href', '/uk');
    await expect(write(page)).toHaveAttribute('href', '/uk#contact');
    await expect(page.locator('.cv-download')).toHaveAttribute('href', LOCALE_INFO.en.pdf);
    await back(page).click();
    await expect(page).toHaveURL('/uk');
    await settled(page);
    expect(errors).toEqual([]);
  });

  test('leads any other visitor to the English pages', async ({ page }) => {
    const errors = pageErrors(page);
    await page.goto('/cv');
    await expectEnglish(page, 'on a direct visit');
    for (const noted of ['/es', '/uk/', '/uk#contact', '//example.com', 'toString']) {
      await page.evaluate((value) => sessionStorage.setItem('home', value), noted);
      await page.goto('/cv');
      await expectEnglish(page, `with ${JSON.stringify(noted)} noted`);
    }
    await page.goto(home);
    await page.goto('/');
    await page.goto('/cv');
    await expectEnglish(page, 'after the Ukrainian page and then /');
    await settled(page);
    expect(errors).toEqual([]);
  });

  test('leads to the English pages where the storage is blocked', async ({ page }) => {
    const errors = pageErrors(page);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() {
          throw new DOMException('Access is denied for this document.', 'SecurityError');
        },
      });
    });
    await page.goto(home);
    await page.goto('/cv');
    await expectEnglish(page, 'with the storage blocked');
    await settled(page);
    expect(errors).toEqual([]);
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('leads to the English pages', async ({ page }) => {
      await page.goto(home);
      await page.goto('/cv');
      await expectEnglish(page, 'without JavaScript');
    });
  });
});

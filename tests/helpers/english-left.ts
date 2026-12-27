import type { Page } from '@playwright/test';
import { wordLeaves } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import { CV_TEXTS, homeCvFor, sourcedOf, type TranslatedLocale } from '../../src/data/cv-text';
import { wordsFor } from '../../src/data/words';

const oneSpaced = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Every English text a page in this language can't show: what the language says otherwise, and what no formal page shows. */
function translatedEnglish(locale: TranslatedLocale): string[] {
  const text = CV_TEXTS[locale];
  const own = wordLeaves(wordsFor(locale), homeCvFor(locale));
  return [
    ...sourcedOf(cv, text)
      .filter(({ english, sourced }) => sourced.text !== english)
      .map(({ english }) => english),
    ...Object.keys(text.labels),
    ...wordLeaves(wordsFor('en'), homeCvFor('en'))
      .filter(({ value }, at) => value !== own[at]!.value)
      .map(({ value }) => value),
    // No translation has these, so a page that read them from the data itself would show them in English.
    ...cv.projects.flatMap(({ built, outcome, milestones }) => [built, outcome, ...milestones.map(({ label }) => label)]),
  ];
}

/**
 * The English texts a translated page still says, to a reader, a screen reader or a search engine, or holds for a script
 * to say; none on a page that is whole. Capitals count, since some lines differ in nothing else. A single word counts
 * only where it is all there is: "Email" may be part of a name. The covers' drawings aren't read: their words stay in
 * English (translations spec §1).
 */
export async function englishLeftOn(page: Page, locale: TranslatedLocale): Promise<string[]> {
  const { shown, parts } = await page.evaluate(() => {
    const covers = [...document.querySelectorAll<HTMLElement>('.tile-cover')];
    const read = (node: Node) => !covers.some((cover) => cover.contains(node));

    // `innerText` joins what a reader sees as one text, past the tags inside it.
    for (const cover of covers) cover.style.display = 'none';
    const shown = document.body.innerText;
    for (const cover of covers) cover.style.removeProperty('display');

    const parts = [document.title];
    for (const meta of document.querySelectorAll<HTMLMetaElement>(
      'meta[name="description"], meta[property="og:title"], meta[property="og:description"]',
    )) {
      parts.push(meta.content);
    }
    for (const element of [...document.querySelectorAll('[aria-label], [alt], [title], [placeholder]')].filter(read)) {
      for (const name of ['aria-label', 'alt', 'title', 'placeholder']) parts.push(element.getAttribute(name) ?? '');
    }
    // What the page hands its scripts, and what they and the structured data hold: each quoted text is one of its own.
    for (const element of [...document.querySelectorAll<HTMLElement>('*')].filter(read)) {
      parts.push(...Object.values(element.dataset).map((value) => value ?? ''));
    }
    for (const script of document.querySelectorAll('script:not([src])')) {
      const code = script.textContent!;
      parts.push(code, ...[...code.matchAll(/(["'`])(.*?)\1/g)].map((match) => match[2]!));
    }
    // The text nodes also hold what this screen hides and a printed page shows.
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      if (read(node) && !node.parentElement!.closest('script, style')) parts.push(node.textContent!);
    }
    return { shown, parts };
  });
  const whole = new Set(parts.map(oneSpaced));
  const all = [shown, ...parts].map(oneSpaced).join('\n');
  const english = [...new Set(translatedEnglish(locale).map(oneSpaced))];
  return english.filter((text) => (text.includes(' ') ? all.includes(text) : whole.has(text)));
}

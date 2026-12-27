import type { Page } from '@playwright/test';
import { englishWordLeaves, wordLeaves } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import { CV_TEXTS, homeCvFor, localizeCv, sourcedOf, type HomeCvText, type TranslatedLocale } from '../../src/data/cv-text';
import { wordsFor, type SiteWords } from '../../src/data/words';
import { TEXT_RULES, wholeWord } from './text-rules';

/** A language's text, and what it says in English on purpose (`TEXT_RULES`). One not on the site's list yet has it too. */
export interface Translated {
  text: HomeCvText;
  words: SiteWords;
  same: readonly string[];
}

/** What a page says: the text a reader sees, as one, and every text of its own. */
interface PageTexts {
  shown: string;
  parts: string[];
}

const listed = (locale: TranslatedLocale): Translated => ({
  text: CV_TEXTS[locale],
  words: wordsFor(locale),
  same: TEXT_RULES[locale]!.same,
});

const oneSpaced = (text: string) => text.replace(/\s+/g, ' ').trim();

/**
 * Every English text a page in this language can't show: the page words it says otherwise or not at all, and of the data
 * what it says otherwise and what no formal page shows.
 */
function translatedEnglish({ text, words, same }: Translated): { ofPages: string[]; ofData: string[] } {
  const own = new Map(wordLeaves(words, localizeCv(cv, text)).map(({ path, value }) => [path, value]));
  const english = englishWordLeaves(homeCvFor('en'));
  const stays = english.filter(({ path }) => same.includes(path)).map(({ value }) => value);
  return {
    ofPages: english
      .filter(({ path, value }) => own.get(path) !== value && !stays.includes(value))
      .map(({ value }) => oneSpaced(value)),
    ofData: [
      ...sourcedOf(cv, text)
        .filter(({ english, sourced }) => sourced.text !== english)
        .map(({ english }) => english),
      ...Object.keys(text.labels),
      // No translation has these, so a page that read them from the data itself would show them in English.
      ...cv.projects.flatMap(({ built, outcome, milestones }) => [built, outcome, ...milestones.map(({ label }) => label)]),
    ].map(oneSpaced),
  };
}

/**
 * The English in what a page says. Capitals count, since some lines differ in nothing else. A single word of the pages
 * counts wherever it stands whole, a single word of the data only where it is all there is: "Testing" may be part of a
 * name.
 */
export function englishIn({ shown, parts }: PageTexts, language: TranslatedLocale | Translated): string[] {
  const { ofPages, ofData } = translatedEnglish(typeof language === 'string' ? listed(language) : language);
  const whole = new Set(parts.map(oneSpaced));
  const all = [shown, ...parts].map(oneSpaced).join('\n');
  const inside = (word: string) => wholeWord(word.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).test(all);
  return [...new Set([...ofData, ...ofPages])].filter((text) => {
    if (text.includes(' ')) return all.includes(text);
    return whole.has(text) || (ofPages.includes(text) && inside(text));
  });
}

/**
 * The English texts a translated page still says, to a reader, a screen reader or a search engine, or holds for a script
 * to say; none on a page that is whole. The covers' drawings aren't read: their words stay in English (translations spec
 * §1). Nor is the data's own name where the structured data gives it as `name`, as it does in every language (spec §8).
 */
export async function englishLeftOn(page: Page, language: TranslatedLocale | Translated): Promise<string[]> {
  const texts = await page.evaluate((ownName) => {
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
    for (const script of document.querySelectorAll<HTMLScriptElement>('script:not([src])')) {
      let code = script.textContent!;
      if (script.type === 'application/ld+json') {
        const { name, ...facts } = JSON.parse(code);
        if (name === ownName) code = JSON.stringify(facts);
      }
      parts.push(code, ...[...code.matchAll(/(["'`])(.*?)\1/g)].map((match) => match[2]!));
    }
    // The text nodes also hold what this screen hides and a printed page shows.
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      if (read(node) && !node.parentElement!.closest('script, style')) parts.push(node.textContent!);
    }
    return { shown, parts };
  }, cv.identity.name);
  return englishIn(texts, language);
}

import { describe, expect, it } from 'vitest';
import { changesText, sheetPage, sheetRows, wordLeaves, wordPlace } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import { cvFor, sourcedOf } from '../../src/data/cv-text';
import { cvWordsFor, wordsFor, type PageWords, type WordsFor } from '../../src/data/words';
import { standInText } from '../helpers/stand-in-text';

const words = wordsFor('en');
const leaves = wordLeaves(words, cvFor('en'));

describe('the words of a language', () => {
  it('are all there, each string by its path', () => {
    const paths = leaves.map(({ path }) => path);
    expect(new Set(paths).size).toBe(paths.length);
    const strings = (value: object, at = ''): [string, string][] =>
      Object.entries(value).flatMap(([key, item]) => {
        if (typeof item === 'string') return [[`${at}${key}`, item]];
        return typeof item === 'object' ? strings(item, `${at}${key}.`) : [];
      });
    const plain = leaves.filter(({ path }) => !path.endsWith(')'));
    expect(plain.map(({ path, value }) => [path, value])).toEqual(strings(words));
  });

  it("hold a function's every answer", () => {
    const answers = (name: string) =>
      leaves.filter(({ path }) => path.startsWith(`${name}(`)).map(({ value }) => value);
    expect(answers('format.period')).toEqual([
      'Aug 2025 – present',
      'Oct 2025 – Oct 2026',
      'Aug 2018 – Oct 2025',
      'Jan 2018 – Jun 2018',
      'May 2015 – Dec 2017',
      'Aug 2025 – present',
    ]);
    expect(answers('format.openTo').sort()).toEqual([
      'B2B contracts',
      'Full-time roles',
      'Full-time roles and B2B contracts',
    ]);
    // Three statuses, each with the three sets of what is open.
    for (const name of ['format.availabilityShort', 'format.availabilityLine']) {
      expect(answers(name), name).toHaveLength(9);
      expect(new Set(answers(name)).size, name).toBe(9);
    }
    expect(answers('hero.portraitAlt')).toEqual(['Portrait of Oleksandr Usenko']);
    expect(answers('portfolio.stackLabel')).toEqual([
      'Apunterra stack',
      'Lessonberg stack',
      'Twind stack',
      'Acteamo stack',
    ]);
  });

  it('refuse a function that has no list of inputs', () => {
    const more = { ...words, layout: { skipLink: () => 'Skip' } } as unknown as PageWords;
    expect(() => wordLeaves(more, cvFor('en'))).toThrow(/layout\.skipLink/);
  });

  it('come in one order, whatever the order of a file', () => {
    const reversed = (value: object): object =>
      Object.fromEntries(
        Object.entries(value)
          .reverse()
          .map(([key, item]) => [key, typeof item === 'object' ? reversed(item) : item]),
      );
    expect(wordLeaves(reversed(words) as PageWords, cvFor('en'))).toEqual(leaves);
  });
});

describe('the words of a language that borrows the English CV', () => {
  const { cv: cvPage, ...site } = cvWordsFor('en');
  const { cv: cvMeta, ...meta } = cvWordsFor('en').meta;
  const { status, openTo, availabilityShort, ...format } = cvWordsFor('en').format;
  const borrowed: WordsFor<false> = { ...site, meta, format, englishCv: { note: ', en inglés' } };

  it("are the English ones without a CV page's, in the same order, and the note on the CV last", () => {
    const onlyOnCv = /^(?:cv|meta\.cv|format\.(?:status|openTo|availabilityShort))(?=[.(])/;
    const shown = leaves.filter(({ path }) => !onlyOnCv.test(path));
    expect(shown.length).toBeLessThan(leaves.length);
    const note = { path: 'englishCv.note', value: ', en inglés' };
    expect(wordLeaves(borrowed, cvFor('en'))).toEqual([...shown, note]);
    // The files' own order changes nothing.
    const { englishCv, ...rest } = borrowed;
    expect(wordLeaves({ englishCv, ...rest } as WordsFor<false>, cvFor('en'))).toEqual([...shown, note]);
  });
});

describe('a word that a language lacks', () => {
  // The type check finds it too, but the script that writes the sheet runs without one.
  it('is named, and never left out of the sheet in silence', () => {
    const { write, ...hero } = words.hero;
    expect(() => wordLeaves({ ...words, hero } as PageWords, cvFor('en'))).toThrow(/hero\.write/);
    const { cv: cvPage, ...noCvPage } = cvWordsFor('en');
    expect(() => wordLeaves(noCvPage as PageWords, cvFor('en'))).toThrow(
      'cv is among the English words, and this language has none',
    );
  });
});

describe("the reader's sheet", () => {
  const text = structuredClone(standInText(cv));
  text.identity.role.text = 'The role, translated';
  text.kept = text.kept.filter((label) => label !== 'Mentoring');
  text.labels.Mentoring = 'The label, translated';
  const rows = sheetRows(cv, text, words, { ...words, layout: { skipLink: 'The skip link, translated' } }, { ownCv: true });

  it('misses no line', () => {
    const expected = [
      ...sourcedOf(cv, text).map(({ path }) => path),
      ...Object.keys(text.labels).map((label) => `labels.${label}`),
      ...text.kept.map((label) => `kept.${label}`),
      ...leaves.map(({ path }) => path),
    ];
    expect(new Set(expected).size).toBe(expected.length);
    expect(rows.map(({ path }) => path).sort()).toEqual(expected.sort());
  });

  it('puts each English line beside its translation', () => {
    const row = (path: string) => rows.find((candidate) => candidate.path === path);
    expect(row('identity.role')).toMatchObject({
      english: 'Senior Frontend Engineer',
      translated: 'The role, translated',
    });
    expect(row('labels.Mentoring')).toMatchObject({ english: 'Mentoring', translated: 'The label, translated' });
    expect(row('kept.TypeScript')).toMatchObject({ english: 'TypeScript', translated: 'TypeScript', kept: true });
    expect(row('layout.skipLink')).toMatchObject({
      english: 'Skip to content',
      translated: 'The skip link, translated',
    });
  });

  // A sentence carries its context; a label or a button's word doesn't.
  it('says where a short label and a word of the pages are used', () => {
    const where = (path: string) => rows.find((candidate) => candidate.path === path)!.where;
    expect(where('kept.Valencia'), "the availability line, the CV's facts, the data for search engines").toBe(
      'home page, CV, search results',
    );
    expect(where('kept.Oleksandr Usenko')).toBe('home page, CV, search results');
    expect(where('kept.Spain')).toBe('CV');
    // A tag; a tag of the lowest tier, which search engines aren't told; a tag that is in a skill group too; only in one.
    expect(where('kept.AI-assisted development')).toBe('home page, search results');
    expect(where('kept.Accessibility')).toBe('home page');
    expect(where('kept.TypeScript')).toBe('home page, CV, search results');
    expect(where('labels.Mentoring')).toBe('home page, CV');
    expect(where('hero.write')).toBe('home page, CV');
    expect(where('hero.skillsLabel')).toBe('home page');
    expect(where('contact.fields.topics.other')).toBe('contact form');
    expect(where('meta.home.title')).toBe('search results, link previews');
    expect(where('format.period(ctaima)')).toBe('home page, CV');
    const without = rows.filter((row) => row.where === undefined).map(({ path }) => path);
    expect(without).toEqual(sourcedOf(cv, text).map(({ path }) => path));
  });

  // The readers of a language without a CV of its own meet none of its lines on a CV.
  it('names no CV among the places of a language that borrows the English one', () => {
    for (const path of ['format.period(ctaima)', 'hero.write', 'links.newTab']) {
      expect(wordPlace(path, { ownCv: true }), path).toBe('home page, CV');
      expect(wordPlace(path, { ownCv: false }), path).toBe('home page');
    }
    expect(wordPlace('meta.home.title', { ownCv: false })).toBe('search results, link previews');
  });

  it('refuses a word whose part of the words file has no place', () => {
    expect(() => wordPlace('footer.madeWith', { ownCv: true })).toThrow(/footer\.madeWith/);
  });

  const page = sheetPage(rows, 'es');

  it('is a page with a numbered row for each line, every cell in its language, and a field for a change', () => {
    expect(page).toMatch(/^<!doctype html>\n<html lang="en">/);
    expect(page.match(/<table>/g)).toHaveLength(1);
    expect(page).toContain('<th>Row</th><th>Where</th><th>English</th><th>Spanish</th><th>Change to</th>');
    expect(page.match(/<tr><td>\d+<\/td>/g)).toEqual(rows.map((_, at) => `<tr><td>${at + 1}</td>`));
    expect(page).toContain(
      '<tr><td>1</td><td><small>identity.role</small></td><td lang="en">Senior Frontend Engineer</td>' +
        '<td lang="es">The role, translated</td>' +
        '<td><textarea lang="es" aria-label="Row 1, change to"></textarea></td></tr>',
    );
    expect(page.match(/<textarea lang="es"/g)).toHaveLength(rows.length);
    // A label that stays is shown as the page has it, with a note.
    expect(page).toMatch(
      /<td>home page, CV, search results; stays as it is<br><small>kept\.TypeScript<\/small><\/td><td lang="en">TypeScript<\/td><td lang="en">TypeScript<\/td>/,
    );
  });

  it('says in both languages what it is and how to send the changes back, and asks nothing of a network', () => {
    for (const lang of ['es', 'en']) {
      const told = new RegExp(`<div lang="${lang}">\\n((?:<p>.+</p>\\n)+)</div>`).exec(page)?.[1];
      expect(told?.match(/<p>/g), lang).toHaveLength(3);
    }
    expect(page.match(/<button/g)).toHaveLength(1);
    expect(page).toContain('Copy my changes');
    expect(page).toContain('aria-label="Your changes, to copy"');
    expect(page).not.toMatch(/\b(src|href|action)=|@import|url\(|fetch\(|localStorage|sessionStorage|document\.cookie/);
  });

  // A preview, a mail app's or a phone's, shows the file and runs no script, so its button does nothing.
  it('says in both languages where to open it, to a reader whose button would do nothing', () => {
    const told = /<noscript>([\s\S]*?)<\/noscript>/.exec(page)?.[1];
    expect(told).toMatch(/<p lang="es">.*\bordenador\b.*<\/p>/);
    expect(told).toMatch(/<p lang="en">.*\bcomputer\b.*<\/p>/);
  });

  // The Ukrainian sheet speaks English.
  it('speaks once to a reader whose own words for it are the English ones', () => {
    const page = sheetPage([{ path: 'x', english: 'A', translated: 'B' }], 'uk');
    expect(page).toContain('<button type="button"><span lang="en">Copy my changes</span></button>');
    expect(page.match(/<p lang="en">/g), 'where to open it').toHaveLength(1);
    expect(page).toContain('<div class="intro">\n<div lang="en">');
    expect(page).not.toMatch(/<(?:p|div|span) lang="uk">/);
    expect(page).toContain('<th>Ukrainian</th>');
    expect(page).toContain('<td lang="uk">B</td><td><textarea lang="uk"');
  });

  it('shows a line as it is written, not as markup', () => {
    const page = sheetPage([{ path: 'x', english: 'A < B & "C"', translated: '<b>D</b>' }], 'es');
    expect(page).toContain('<td lang="en">A &lt; B &amp; "C"</td><td lang="es">&lt;b&gt;D&lt;/b&gt;</td>');
  });
});

describe('the changes a reader copies', () => {
  // The number alone wouldn't do: it shifts when the data changes, and some lines read the same as another.
  it('are the filled rows, each with its number, its path, the line as it is and the text proposed', () => {
    const text = changesText([
      { row: '1', path: 'contact.title', now: 'Contacto', change: '' },
      { row: '2', path: 'hero.write', now: 'Escríbeme', change: ' Escríbeme ya\n' },
      { row: '3', path: 'cv.sections.summary', now: 'Perfil', change: '  \n' },
      { row: '12', path: 'x[0]', now: 'un 30\u00A0%', change: 'el 30\u00A0%' },
    ]);
    expect(text).toBe(
      'Row 2 (hero.write)\nNow: Escríbeme\nChange to: Escríbeme ya\n\n' +
        'Row 12 (x[0])\nNow: un 30\u00A0%\nChange to: el 30\u00A0%',
    );
  });

  it('take one line each, whatever line breaks were typed', () => {
    const change = 'Te respondo\n en uno \n\no dos días, un 30\u00A0%\nmás';
    expect(changesText([{ row: '1', path: 'x', now: 'A', change }])).toBe(
      'Row 1 (x)\nNow: A\nChange to: Te respondo en uno o dos días, un 30\u00A0% más',
    );
  });

  it('are none when nothing was written', () => {
    expect(changesText([{ row: '1', path: 'contact.title', now: 'Contacto', change: ' ' }])).toBe('');
  });

  it('are put together by the page itself, with the same function', () => {
    const page = sheetPage([{ path: 'x', english: 'A', translated: 'B' }], 'es');
    expect(page).toContain(`const changesText = (${changesText});`);
  });
});

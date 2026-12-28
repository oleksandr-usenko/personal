import { describe, expect, it, vi } from 'vitest';
import { sheetRows } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import {
  CV_TEXTS,
  cvFor,
  homeCvFor,
  localizeCv,
  sourcedOf,
  staleSources,
  textProblems,
  type HomeCv,
  type HomeCvText,
} from '../../src/data/cv-text';
import { wordsFor } from '../../src/data/words';
import { LOCALE_INFO, LOCALES, ownsCv } from '../../src/lib/locales';
import { englishIn } from '../helpers/english-left';
import { englishOfWords } from '../helpers/english-of-words';
import { cyrillicLookAlikes, latinRuns, outsideLatin } from '../helpers/latin';
import { looseUnit, numbersOf } from '../helpers/numbers';
import { PHONE_PATTERN } from '../helpers/phone';
import { standInText } from '../helpers/stand-in-text';
import { stringsIn } from '../helpers/strings-in';
import { rulesFor, TRACTION } from '../helpers/text-rules';

const text = () => structuredClone(standInText(cv));

describe("a language's text for the CV data", () => {
  it('accepts a complete translation and shows it', () => {
    const t = text();
    t.experience.ctaima!.bullets[0]!.text = 'X';
    expect(textProblems(cv, t, true)).toEqual([]);
    expect(localizeCv(cv, t).experience.find(({ id }) => id === 'ctaima')!.bullets[0]).toBe('X');
  });

  it('refuses a missing or an extra sentence, naming it', () => {
    const missing = text();
    missing.experience.ctaima!.bullets.pop();
    expect(textProblems(cv, missing, true)).toEqual([expect.stringContaining('experience.ctaima.bullets')]);
    const extra = text();
    extra.projects.ghost = extra.projects.twind!;
    expect(textProblems(cv, extra, true)).toEqual([expect.stringContaining('projects.ghost')]);
    const noRole = text();
    delete noRole.experience.cleveroad;
    expect(() => localizeCv(cv, noRole)).toThrow(/experience\.cleveroad/);
  });

  it('refuses an empty sentence or label, which would leave a hole on the page', () => {
    const sentence = text();
    sentence.projects.lessonberg!.cvBullets[0]!.text = ' ';
    expect(textProblems(cv, sentence, true)).toEqual([expect.stringContaining('projects.lessonberg.cvBullets[0]')]);
    const label = text();
    label.kept = label.kept.filter((name) => name !== 'Mentoring');
    label.labels.Mentoring = '';
    expect(textProblems(cv, label, true)).toEqual([expect.stringContaining('labels.Mentoring')]);
  });

  it('wants `built` and `status` exactly where the home page shows them', () => {
    const work = text();
    work.projects.twind!.built = { from: 'x', text: 'y' };
    expect(textProblems(cv, work, true)).toEqual([expect.stringContaining('projects.twind.built')]);
    const side = text();
    delete side.projects.apunterra!.built;
    expect(textProblems(cv, side, true)).toEqual([expect.stringContaining('projects.apunterra.built')]);
    const workStatus = text();
    workStatus.projects.acteamo!.status = { from: 'x', text: 'y' };
    expect(textProblems(cv, workStatus, true)).toEqual([expect.stringContaining('projects.acteamo.status')]);
    const noStatus = text();
    delete noStatus.projects.lessonberg!.status;
    expect(textProblems(cv, noStatus, true)).toEqual([expect.stringContaining('projects.lessonberg.status')]);
  });

  it('wants every short label translated or kept, never both, and none that the data lacks', () => {
    const none = text();
    none.kept = none.kept.filter((label) => label !== 'Mentoring');
    expect(textProblems(cv, none, true)).toEqual([expect.stringContaining('Mentoring')]);
    const both = text();
    both.labels.Mentoring = 'X';
    expect(textProblems(cv, both, true)).toEqual([expect.stringContaining('Mentoring')]);
    const stray = text();
    stray.labels['No such label'] = 'X';
    expect(textProblems(cv, stray, true)).toEqual([expect.stringContaining('No such label')]);
  });

  it('names the translations to read again when an English sentence changes', () => {
    const t = text();
    t.identity.headline.from = 'An older headline.';
    expect(staleSources(cv, t)).toEqual([
      `identity.headline: made from "An older headline."; the English is now "${cv.identity.headline}". ` +
        'Read the translation again, then copy the new English into `from`.',
    ]);
    expect(textProblems(cv, t, true)).toEqual([]); // a stale source fails this test, not the build (spec §5)
  });

  it('pairs every sentence it holds with the English one', () => {
    const t = text();
    const held = stringsIn(t)
      .filter(({ path }) => path.endsWith('.from'))
      .map(({ path }) => path.replace(/\.from$/, ''));
    expect(sourcedOf(cv, t).map(({ path }) => path).sort()).toEqual(held.sort());
    expect(staleSources(cv, t)).toEqual([]);
  });

  it('leaves only facts in English', () => {
    const t = text();
    for (const { sourced } of sourcedOf(cv, t)) sourced.text = `«${sourced.from}»`;
    t.labels = Object.fromEntries(t.kept.map((label) => [label, `«${label}»`]));
    t.kept = [];
    const english = stringsIn(localizeCv(cv, t)).filter(({ value }) => !/^«.*»$/.test(value));
    const places = new Set(english.map(({ path }) => path.replace(/\[\d+\]/g, '[]')));
    expect([...places].sort()).toEqual(
      [
        ...['stackLine', 'email', 'location.countryCode', 'location.timezone'].map((key) => `identity.${key}`),
        ...['availability.status', 'availability.openTo[]'].map((key) => `identity.${key}`),
        ...['linkedin', 'github', 'website'].map((key) => `identity.links.${key}`),
        ...['id', 'company', 'companyNote', 'project', 'start', 'end', 'stack[]'].map((key) => `experience[].${key}`),
        ...['id', 'name', 'url', 'stack[]'].map((key) => `projects[].${key}`),
        'skillTags[].tier',
        'education[].year',
      ].sort(),
    );
  });
});

describe('cvFor', () => {
  it("stops the build on a text that doesn't fit the data, naming the language's file", async () => {
    const text = structuredClone(CV_TEXTS.es);
    delete text.experience.cleveroad;
    vi.resetModules();
    vi.doMock('../../src/data/cv.es', () => ({ cvEs: text }));
    try {
      await expect(import('../../src/data/cv-text')).rejects.toThrow(
        "cv.es.ts doesn't fit cv.ts:\nexperience.cleveroad: missing",
      );
    } finally {
      vi.doUnmock('../../src/data/cv.es');
      vi.resetModules();
    }
  });

  it('never hands a page what no formal page shows', () => {
    for (const project of cvFor('en').projects) {
      expect(project).not.toHaveProperty('outcome');
      expect(project).not.toHaveProperty('milestones');
      expect('built' in project).toBe(!project.work);
    }
    expect(cvFor('en').projects.filter((p) => p.work).map((p) => p.id)).toEqual(['twind', 'acteamo']);
  });
});

describe('numbersOf', () => {
  it('reads the same numbers in both ways of writing them', () => {
    expect(numbersOf('cut by 94% (43s to 2.6s), 1.3 MB, under 5,000, Vue 2/3, B2B', '.')).toEqual(
      numbersOf('un 94 % (de 43 s a 2,6 s), 1,3 MB, menos de 5000, Vue 2/3, B2B', ','),
    );
    expect(numbersOf('5.000', ',')).toEqual(['5000']);
    expect(numbersOf('2,7 s', ',')).not.toEqual(numbersOf('2.6s', '.'));
  });

  it('drops only what groups thousands', () => {
    for (const space of [' ', '\u00a0', '\u202f']) {
      expect(numbersOf(`1${space}250${space}000,5`, ',')).toEqual(['1250000.5']);
    }
    expect(numbersOf('1,250,000.5', '.')).toEqual(['1250000.5']);
    expect(numbersOf('in 2015, 100 of 43,2018', '.')).toEqual(['100', '2015', '2018', '43']);
  });
});

describe('looseUnit', () => {
  const found = (language: string, text: string) => looseUnit(rulesFor(language)).test(text);

  it('finds a number that a line could part from its unit', () => {
    for (const text of ['un 94 %', 'un 94%', 'de 43 s a 2,6 s', '43s', '1,3 MB,', '9 kB']) {
      expect(found('es', text), text).toBe(true);
    }
    for (const text of ['un 94\u00A0%', 'de 43\u00A0s', '1,3\u00A0MB', 'en 8 semanas', 'B2B']) {
      expect(found('es', text), text).toBe(false);
    }
  });

  // Cyrillic letters, which `\b` takes for no letters at all.
  it('goes by the units of the language, and finds a space where it writes none', () => {
    for (const text of ['на 30 %', 'на 30\u00A0%', 'з 1,7 с до', 'з 1,7с', '0,9 МБ)', '9 кБ']) {
      expect(found('uk', text), text).toBe(true);
    }
    for (const text of ['на 30%', 'з 1,7\u00A0с до', '0,9\u00A0МБ)', '3 сервіси', '8 модулях']) {
      expect(found('uk', text), text).toBe(false);
    }
  });
});

describe('latinRuns', () => {
  it('reads words in Latin letters that stand together as one', () => {
    expect(latinRuns('B2B-платформа на React Native і Vue 3, 1,3 МБ (CI/CD)')).toEqual(['B2B', 'React Native', 'Vue', 'CI', 'CD']);
    expect(latinRuns('Spec-Driven Development, JS-чанк')).toEqual(['Spec-Driven Development', 'JS']);
    // A Latin letter that looks like the Cyrillic one it stands for.
    expect(latinRuns('1,1\u00A0c')).toEqual(['c']);
    expect(latinRuns('1,1\u00A0с')).toEqual([]);
  });
});

describe('cyrillicLookAlikes', () => {
  it('finds a Latin name typed in the Cyrillic letters that look like it', () => {
    expect(cyrillicLookAlikes('В2В-контракт, з Валенсії (СЕТ)')).toEqual(['В2В', 'СЕТ']);
    // The same in Latin letters, a unit after its space, and abbreviations with a letter that has no Latin twin.
    expect(cyrillicLookAlikes('B2B-контракт (CET), 1,3\u00A0МБ, у ЄС, ШІ. В основі')).toEqual([]);
  });
});

describe('the rules of a language', () => {
  it('stop a language that has none, by its name', () => {
    for (const language of ['de', 'toString']) {
      expect(() => rulesFor(language)).toThrow(`text-rules.ts has no rules for "${language}"`);
    }
  });
});

describe('what looks for English on a page', () => {
  const found = (line: string) => englishIn({ shown: line, parts: [line] }, 'es');

  it('finds one English word of the pages inside a longer line', () => {
    expect(found('Mira la sección Skills de esta página')).toEqual(['Skills']);
    expect(found('Mira la sección Skillset de esta página')).toEqual([]);
    // The Spanish pages say "Portfolio" themselves.
    expect(found('Mira la sección Portfolio de esta página')).toEqual([]);
    // A short label may be part of a name, so a word of one counts only alone.
    expect(found('React Testing Library, Performance API')).toEqual([]);
    expect(found('Performance')).toEqual(['Performance']);
  });
});

// What holds in each language the site is translated into (spec §5). One more on the list needs its rules in
// `text-rules.ts`: without them this file doesn't load.

describe.each(LOCALES.filter((locale) => locale !== 'en'))('the text in "%s"', (locale) => {
  const translation: HomeCvText = CV_TEXTS[locale];
  const rules = rulesFor(locale);
  /** The data as this language's pages show it: its CV page too, where it has one. */
  const local: HomeCv = ownsCv(locale) ? cvFor(locale) : homeCvFor(locale);
  /** Every sentence, short label and word of its pages beside the English, the functions' answers included. */
  const rows = sheetRows(cv, translation, wordsFor('en'), wordsFor(locale), { ownCv: ownsCv(locale) });

  it('is complete, with nothing extra', () => expect(textProblems(cv, translation, ownsCv(locale))).toEqual([]));

  it('was made from the English the site has now', () => expect(staleSources(cv, translation)).toEqual([]));

  // A page's words carry no `from`: the file holds the English each was translated from.
  it('was made from the English page words the site has now', async () => {
    const whatToDo =
      `The English page words have changed. For each line that differs, read the translation in words.${locale}.ts again ` +
      'and change it where it has to; only then run this test with -u';
    const file = `snapshots/english-of-words.${locale}.json`;
    await expect(englishOfWords(wordsFor(locale)), whatToDo).toMatchFileSnapshot(file);
  });

  it('states the same numbers as the English, in every sentence, label and word', () => {
    for (const { path, english, translated } of rows) {
      expect(numbersOf(translated, rules.decimal), path).toEqual(numbersOf(english, '.'));
    }
  });

  it('leaves no word empty', () => {
    expect(rows.filter(({ translated }) => translated.trim() === '').map(({ path }) => path)).toEqual([]);
  });

  it('keeps a number and its unit on one line, with a no-break space', () => {
    const shown = [...stringsIn(local), ...rows.map(({ path, translated }) => ({ path, value: translated }))];
    const loose = looseUnit(rules);
    expect(shown.filter(({ value }) => loose.test(value)).map(({ path }) => path)).toEqual([]);
  });

  it('holds no phone number', () => {
    const everything = [JSON.stringify(translation), ...rows.map(({ translated }) => translated)].join('\n');
    expect(everything).not.toMatch(PHONE_PATTERN);
  });

  it('makes no traction claim for Lessonberg', () => {
    expect(JSON.stringify(translation.projects.lessonberg)).not.toMatch(TRACTION[locale]!);
    // Acteamo's text says how many companies use it, so there the pattern has something to find.
    expect(translation.projects.acteamo!.product.text).toMatch(TRACTION[locale]!);
  });

  it('gives a work project the title held at that company, and no higher', () => {
    for (const project of local.projects.filter((p) => p.work)) {
      const job = local.experience.find((role) => project.role.endsWith(`, ${role.company}`));
      expect(project.role.toLowerCase(), project.id).toBe(`${job?.title}, ${job?.company}`.toLowerCase());
    }
  });

  it('words both side projects the same', () => {
    expect(new Set(local.projects.filter((p) => !p.work).map((p) => p.role)).size).toBe(1);
  });

  // A language with font files of its own has a test that reads those files (`uk-fonts.test.ts`).
  it.runIf(LOCALE_INFO[locale].fonts === 'latin')('uses only characters the fonts can draw', () => {
    expect(outsideLatin(rows.map(({ translated }) => translated).join(''))).toEqual([]);
  });

  it('keeps English only where the list says so', () => {
    const same = rows.filter(({ english, translated, kept }) => !kept && translated === english);
    expect(same.map(({ path }) => path)).toEqual(rules.same);
  });
});

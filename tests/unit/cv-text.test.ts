import { describe, expect, it, vi } from 'vitest';
import { wordLeaves, type WordFacts } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import {
  CV_TEXTS,
  cvFor,
  localizeCv,
  sourcedOf,
  staleSources,
  textProblems,
  type CvText,
  type TranslatedLocale,
} from '../../src/data/cv-text';
import { wordsFor } from '../../src/data/words';
import { LOCALES } from '../../src/lib/locales';
import { outsideLatin } from '../helpers/latin';
import { numbersOf } from '../helpers/numbers';
import { PHONE_PATTERN } from '../helpers/phone';
import { standInText } from '../helpers/stand-in-text';

const text = () => structuredClone(standInText(cv));

/** Every string inside a value, by its path: "experience[0].title". */
function stringsIn(value: unknown, path = ''): { path: string; value: string }[] {
  if (typeof value === 'string') return [{ path, value }];
  if (Array.isArray(value)) return value.flatMap((item, at) => stringsIn(item, `${path}[${at}]`));
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) => stringsIn(item, path ? `${path}.${key}` : key));
}

describe("a language's text for the CV data", () => {
  it('accepts a complete translation and shows it', () => {
    const t = text();
    t.experience.ctaima!.bullets[0]!.text = 'X';
    expect(textProblems(cv, t)).toEqual([]);
    expect(localizeCv(cv, t).experience[0]!.bullets[0]).toBe('X');
  });

  it('refuses a missing or an extra sentence, naming it', () => {
    const missing = text();
    missing.experience.ctaima!.bullets.pop();
    expect(textProblems(cv, missing)).toEqual([expect.stringContaining('experience.ctaima.bullets')]);
    const extra = text();
    extra.projects.ghost = extra.projects.twind!;
    expect(textProblems(cv, extra)).toEqual([expect.stringContaining('projects.ghost')]);
    const noRole = text();
    delete noRole.experience.cleveroad;
    expect(() => localizeCv(cv, noRole)).toThrow(/experience\.cleveroad/);
  });

  it('refuses an empty sentence or label, which would leave a hole on the page', () => {
    const sentence = text();
    sentence.projects.lessonberg!.cvBullets[0]!.text = ' ';
    expect(textProblems(cv, sentence)).toEqual([expect.stringContaining('projects.lessonberg.cvBullets[0]')]);
    const label = text();
    label.kept = label.kept.filter((name) => name !== 'Mentoring');
    label.labels.Mentoring = '';
    expect(textProblems(cv, label)).toEqual([expect.stringContaining('labels.Mentoring')]);
  });

  it('wants `built` and `status` exactly where the home page shows them', () => {
    const work = text();
    work.projects.twind!.built = { from: 'x', text: 'y' };
    expect(textProblems(cv, work)).toEqual([expect.stringContaining('projects.twind.built')]);
    const side = text();
    delete side.projects.apunterra!.built;
    expect(textProblems(cv, side)).toEqual([expect.stringContaining('projects.apunterra.built')]);
    const workStatus = text();
    workStatus.projects.acteamo!.status = { from: 'x', text: 'y' };
    expect(textProblems(cv, workStatus)).toEqual([expect.stringContaining('projects.acteamo.status')]);
    const noStatus = text();
    delete noStatus.projects.lessonberg!.status;
    expect(textProblems(cv, noStatus)).toEqual([expect.stringContaining('projects.lessonberg.status')]);
  });

  it('wants every short label translated or kept, never both, and none that the data lacks', () => {
    const none = text();
    none.kept = none.kept.filter((label) => label !== 'Mentoring');
    expect(textProblems(cv, none)).toEqual([expect.stringContaining('Mentoring')]);
    const both = text();
    both.labels.Mentoring = 'X';
    expect(textProblems(cv, both)).toEqual([expect.stringContaining('Mentoring')]);
    const stray = text();
    stray.labels['No such label'] = 'X';
    expect(textProblems(cv, stray)).toEqual([expect.stringContaining('No such label')]);
  });

  it('names the translations to read again when an English sentence changes', () => {
    const t = text();
    t.identity.headline.from = 'An older headline.';
    expect(staleSources(cv, t)).toEqual([
      `identity.headline: made from "An older headline."; the English is now "${cv.identity.headline}". ` +
        'Read the translation again, then copy the new English into `from`.',
    ]);
    expect(textProblems(cv, t)).toEqual([]); // a stale source fails this test, not the build (spec §5)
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
        ...['name', 'stackLine', 'email', 'location.countryCode', 'location.timezone'].map((key) => `identity.${key}`),
        ...['availability.status', 'availability.openTo[]'].map((key) => `identity.${key}`),
        ...['linkedin', 'github', 'website'].map((key) => `identity.links.${key}`),
        ...['id', 'company', 'companyNote', 'start', 'end', 'stack[]'].map((key) => `experience[].${key}`),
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

// What holds in each language the site is translated into (spec §5). One more on the list makes the type check ask for
// its line in each of these three.

/** The sign a language writes before a decimal part. */
const DECIMAL: Record<TranslatedLocale, '.' | ','> = { es: ',' };
/** What would claim an audience for Lessonberg, as `cv-data.test.ts` has it for English. */
const TRACTION: Record<TranslatedLocale, RegExp> = {
  es: /\busuari[oa]s?\b|\b(?:usad|utilizad)[oa]s? por\b|\blo usan\b|\bclientes?\b/i,
};
/** The paths of the sentences and of the page words that read as in English on purpose. */
const SAME: Record<TranslatedLocale, { sentences: string[]; words: string[] }> = {
  es: {
    sentences: ['identity.role', 'experience.ctaima.title', 'experience.datacave.title', 'experience.cleveroad.title'],
    words: ['header.portfolio', 'header.cv', 'portfolio.title', 'cv.navLabel', 'cv.sections.portfolio', 'cv.stack'],
  },
};
/** Stands in for the data wherever a page word takes a fact, so that a new project or another city changes no word. */
const ANY_FACTS: WordFacts = {
  identity: { name: 'NAME', location: { city: 'CITY', timezone: 'TIME ZONE' } },
  experience: [{ id: 'a job', start: '2001-01', end: '2002-02' }],
  projects: [{ id: 'a project', name: 'PROJECT' }],
};
/** A number with an ordinary space before its unit, where a line could break between the two. */
const LOOSE_UNIT = /\d (?:%|(?:s|MB|kB)\b)/;

describe.each(LOCALES.filter((locale) => locale !== 'en'))('the text in "%s"', (locale) => {
  const translation: CvText = CV_TEXTS[locale];
  const same: { sentences: string[]; words: string[] } = SAME[locale];
  const local = cvFor(locale);
  const englishLeaves = wordLeaves(wordsFor('en'), cvFor('en'));
  const leaves = wordLeaves(wordsFor(locale), local).map((leaf, at) => ({ ...leaf, english: englishLeaves[at]!.value }));
  const everything = [JSON.stringify(translation), ...leaves.map(({ value }) => value)].join('\n');

  it('is complete, with nothing extra', () => expect(textProblems(cv, translation)).toEqual([]));

  it('was made from the English the site has now', () => expect(staleSources(cv, translation)).toEqual([]));

  // A page's words carry no `from`: the file holds the English each was translated from.
  it('was made from the English page words the site has now', async () => {
    const words = wordLeaves(wordsFor('en'), ANY_FACTS);
    const made = Object.fromEntries(words.map(({ path, value }) => [path, value]));
    const whatToDo =
      `The English page words have changed. For each line that differs, read the translation in words.${locale}.ts again ` +
      'and change it where it has to; only then run this test with -u';
    const file = `snapshots/english-of-words.${locale}.json`;
    await expect(`${JSON.stringify(made, null, 2)}\n`, whatToDo).toMatchFileSnapshot(file);
  });

  it('states the same numbers as the English, in every sentence, label and word', () => {
    for (const { path, english, sourced } of sourcedOf(cv, translation)) {
      expect(numbersOf(sourced.text, DECIMAL[locale]), path).toEqual(numbersOf(english, '.'));
    }
    for (const [label, own] of Object.entries(translation.labels)) {
      expect(numbersOf(own, DECIMAL[locale]), `labels.${label}`).toEqual(numbersOf(label, '.'));
    }
    for (const { path, english, value } of leaves) {
      expect(numbersOf(value, DECIMAL[locale]), path).toEqual(numbersOf(english, '.'));
    }
  });

  it('leaves no word empty', () => {
    expect(leaves.filter(({ value }) => value.trim() === '').map(({ path }) => path)).toEqual([]);
  });

  it('keeps a number and its unit on one line, with a no-break space', () => {
    const shown = [...stringsIn(local), ...leaves];
    expect(shown.filter(({ value }) => LOOSE_UNIT.test(value)).map(({ path }) => path)).toEqual([]);
  });

  it('holds no phone number', () => expect(everything).not.toMatch(PHONE_PATTERN));

  it('makes no traction claim for Lessonberg', () => {
    expect(JSON.stringify(translation.projects.lessonberg)).not.toMatch(TRACTION[locale]);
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

  it('uses only characters the fonts can draw', () => expect(outsideLatin(everything)).toEqual([]));

  it('keeps English only where the list says so', () => {
    const sentences = sourcedOf(cv, translation).filter(({ english, sourced }) => sourced.text === english);
    expect(sentences.map(({ path }) => path)).toEqual(same.sentences);
    expect(leaves.filter(({ english, value }) => value === english).map(({ path }) => path)).toEqual(same.words);
  });
});

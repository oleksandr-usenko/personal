import { describe, expect, it, vi } from 'vitest';
import { CV_PAGE_WORDS, OPEN_TO_SETS, sheetRows, STATUSES } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import { HOME_BULLETS, localizeCv, staleSources, textProblems } from '../../src/data/cv-text';
import { cvUk } from '../../src/data/cv.uk';
import { wordsEn } from '../../src/data/words.en';
import { wordsUk } from '../../src/data/words.uk';
import { englishIn } from '../helpers/english-left';
import { englishOfWords } from '../helpers/english-of-words';
import { latinRuns } from '../helpers/latin';
import { numbersOf } from '../helpers/numbers';
import { PHONE_PATTERN } from '../helpers/phone';
import { TEXT_RULES, TRACTION } from '../helpers/text-rules';
import { wordAt } from '../helpers/word-at';

// The Ukrainian text, which no page reads yet: `cv-text.test.ts` checks the languages on the list, and this one isn't on
// it. Its readers get the English CV (translations spec §2), so it holds only what its own pages show.

const rules = TEXT_RULES.uk!;
/** Every line of both files beside its English, the functions' answers included. */
const rows = sheetRows(cv, cvUk, wordsEn, wordsUk);
const leaves = rows.map(({ path, translated }) => ({ path, value: translated }));

describe('the Ukrainian text', () => {
  it('is complete, with nothing extra', () => expect(textProblems(cv, cvUk, false)).toEqual([]));

  it('was made from the English the site has now', () => expect(staleSources(cv, cvUk)).toEqual([]));

  // A page's words carry no `from`: the file holds the English each was translated from.
  it('was made from the English page words the site has now', async () => {
    const whatToDo =
      'The English page words have changed. For each line that differs, read the translation in words.uk.ts again and ' +
      'change it where it has to; only then run this test with -u';
    await expect(englishOfWords(wordsUk), whatToDo).toMatchFileSnapshot('snapshots/english-of-words.uk.json');
  });

  it('writes the name in its own letters', () => {
    expect(cvUk.labels[cv.identity.name]).toBe('Олександр Усенко');
  });

  it("has each role's bullets that the home page shows, and no more", () => {
    for (const [id, role] of Object.entries(cvUk.experience)) {
      const english = cv.experience.find((job) => job.id === id)!;
      expect(role.bullets, id).toHaveLength(Math.min(HOME_BULLETS, english.bullets.length));
    }
  });

  it('has no words that only a CV page shows', () => {
    expect(CV_PAGE_WORDS.filter((path) => wordAt(wordsUk, path) !== undefined)).toEqual([]);
  });

  it("has a row in the reader's sheet for every line, and none of a CV page's", () => {
    expect(rows.filter(({ english, translated }) => !english || !translated)).toEqual([]);
    expect(rows.some(({ path }) => /summary|cvBullets|^cv\.|meta\.cv/.test(path))).toBe(false);
    const row = (path: string) => rows.find((candidate) => candidate.path === path);
    expect(row('hero.write')).toMatchObject({ english: 'Write to me', translated: wordsUk.hero.write });
    expect(row('links.newTab')).toMatchObject({ english: '(opens in a new tab)', translated: wordsUk.links.newTab });
    expect(rows.at(-1)).toMatchObject({ path: 'englishCv.note', english: ', in English', where: 'home page' });
  });

  it('keeps English only where the list says so', () => {
    const same = rows.filter(({ english, translated, kept }) => !kept && translated === english);
    expect(same.map(({ path }) => path)).toEqual(rules.same);
  });

  // "CV" is a word of the CV page too, which has no Ukrainian: only the list says that it may stay.
  it('holds nothing that the search for English on a page would find', () => {
    const parts = leaves.map(({ value }) => value);
    expect(englishIn({ shown: '', parts }, { text: cvUk, words: wordsUk, same: rules.same })).toEqual([]);
  });

  it('makes no traction claim for Lessonberg', () => {
    expect(JSON.stringify(cvUk.projects.lessonberg)).not.toMatch(TRACTION.uk!);
    // Acteamo's text says how many companies use it, so there the pattern has something to find.
    expect(cvUk.projects.acteamo!.product.text).toMatch(TRACTION.uk!);
  });

  it('gives a work project the title held at that company, and words both side projects the same', () => {
    const { experience, projects } = localizeCv(cv, cvUk);
    for (const project of projects.filter(({ work }) => work)) {
      const job = experience.find(({ company }) => project.role.endsWith(`, ${company}`));
      expect(project.role, project.id).toBe(`${job?.title}, ${job?.company}`);
    }
    expect(new Set(projects.filter(({ work }) => !work).map(({ role }) => role)).size).toBe(1);
  });
});

describe('a Ukrainian sentence built from parts', () => {
  it('says every status with everything that can be open, with the city declined', () => {
    const lines = STATUSES.flatMap((status) =>
      OPEN_TO_SETS.map((openTo) => wordsUk.format.availabilityLine(status, openTo, 'Валенсія', 'CET')),
    );
    for (const line of lines) {
      expect(line).toMatch(/\p{Script=Cyrillic}/u);
      expect(line).toContain('Валенсії');
      expect(line).not.toContain('Валенсія');
    }
    expect(new Set(lines).size).toBe(9);
  });

  it('declines the name', () => {
    expect(wordsUk.hero.portraitAlt('Олександр Усенко')).toBe('Портрет Олександра Усенка');
  });

  it('stops at a word whose form it lacks', () => {
    expect(() => wordsUk.format.availabilityLine('available-now', ['b2b-contract'], 'Київ', 'EET')).toThrow(
      'words.uk.ts has no genitive form of "Київ"',
    );
    // A name every object has.
    expect(() => wordsUk.hero.portraitAlt('toString')).toThrow('words.uk.ts has no genitive form of "toString"');
  });

  // The home page's description names the city, so the file can't even load with one it has no form of.
  it('stops the build when the data names another city', async () => {
    const { identity } = cv;
    const moved = { ...cv, identity: { ...identity, location: { ...identity.location, city: 'Kyiv' } } };
    vi.resetModules();
    vi.doMock('../../src/data/cv', () => ({ cv: moved }));
    try {
      await expect(import('../../src/data/words.uk')).rejects.toThrow('words.uk.ts has no locative form of "Kyiv"');
    } finally {
      vi.doUnmock('../../src/data/cv');
      vi.resetModules();
    }
  });

  it('writes a month in its short form', () => {
    expect(wordsUk.format.period('2025-03', 'present')).toMatch(/^берез\. 2025/);
  });
});

describe('every Ukrainian line', () => {
  /** The names the data keeps, and what the trade says in English. */
  const names = [
    ...cvUk.kept,
    ...cv.experience.flatMap(({ company, companyNote = '', stack }) => [company, companyNote, ...stack]),
    ...cv.projects.flatMap(({ name, stack }) => [name, ...stack]),
  ];
  const allowedLatin = new Set([...names, ...rules.latinAllowed!].flatMap(latinRuns));

  it("follows the text's own rules", () => {
    for (const { path, value } of leaves) {
      expect(value, path).not.toMatch(/\d[ \u00A0]%/u); // "30%"
      expect(value, path).not.toMatch(/\d (?:с|МБ|кБ)(?![\p{L}\p{N}])/u); // a no-break space, never a plain one
      expect(value, path).not.toMatch(/'/); // the apostrophe is U+2019
      expect(value, path).not.toMatch(PHONE_PATTERN);
    }
  });

  it('has Latin letters only in a name or in a word on the list', () => {
    for (const { path, value } of leaves) {
      expect(latinRuns(value).filter((run) => !allowedLatin.has(run)), path).toEqual([]);
    }
  });

  it('states the same numbers as the English', () => {
    for (const { path, english, translated } of rows) {
      expect(numbersOf(translated, rules.decimal), path).toEqual(numbersOf(english, '.'));
    }
  });
});

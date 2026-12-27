import { describe, expect, it, vi } from 'vitest';
import { OPEN_TO_SETS, sheetRows, STATUSES } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import { cvUk } from '../../src/data/cv.uk';
import { wordsEn } from '../../src/data/words.en';
import { wordsUk } from '../../src/data/words.uk';
import { cyrillicLookAlikes, latinRuns } from '../helpers/latin';
import { rulesFor } from '../helpers/text-rules';

// What only the Ukrainian text has to get right: another alphabet, words that decline, and an English CV to name.
// `cv-text.test.ts` checks it for all that holds in every language.

/** Every line of both files beside its English, the functions' answers included. */
const rows = sheetRows(cv, cvUk, wordsEn, wordsUk, { ownCv: false });

describe('the Ukrainian text', () => {
  it('writes the name in its own letters', () => {
    expect(cvUk.labels[cv.identity.name]).toBe('Олександр Усенко');
  });

  it("has a row in the reader's sheet for every line, and none of a CV page's", () => {
    expect(rows.filter(({ english, translated }) => !english || !translated)).toEqual([]);
    expect(rows.some(({ path }) => /summary|cvBullets|^cv\.|meta\.cv/.test(path))).toBe(false);
    // These readers get the English CV, so none of their lines is on one.
    expect(rows.filter(({ where }) => /\bCV\b/.test(where ?? ''))).toEqual([]);
    const row = (path: string) => rows.find((candidate) => candidate.path === path);
    expect(row('hero.write')).toMatchObject({ english: 'Write to me', translated: wordsUk.hero.write, where: 'home page' });
    expect(row('links.newTab')).toMatchObject({ english: '(opens in a new tab)', translated: wordsUk.links.newTab });
    expect(row(`labels.${cv.identity.location.city}`)).toMatchObject({ where: 'home page, search results' });
    expect(rows.at(-1)).toMatchObject({ path: 'englishCv.note', english: ', in English', where: 'home page' });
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
  const allowedLatin = new Set([...names, ...rulesFor('uk').latinAllowed!].flatMap(latinRuns));

  // U+2019: never the typewriter's, the letter apostrophe, the opening quote or the backtick.
  it('has one apostrophe', () => {
    expect(rows.filter(({ translated }) => /['\u02BC\u2018`]/.test(translated)).map(({ path }) => path)).toEqual([]);
    expect(rows.some(({ translated }) => translated.includes('\u2019'))).toBe(true);
  });

  it('has Latin letters only in a name or in a word on the list', () => {
    for (const { path, translated } of rows) {
      expect(latinRuns(translated).filter((run) => !allowedLatin.has(run)), path).toEqual([]);
    }
  });

  it('types no Latin name in Cyrillic letters', () => {
    for (const { path, translated } of rows) expect(cyrillicLookAlikes(translated), path).toEqual([]);
  });
});

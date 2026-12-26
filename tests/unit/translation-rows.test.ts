import { describe, expect, it } from 'vitest';
import { KEPT_NOTE, sheetPage, sheetRows, wordLeaves } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import { cvFor, sourcedOf } from '../../src/data/cv-text';
import { wordsFor, type PageWords } from '../../src/data/words';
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
      'Oct 2025 – Oct 2026',
      'Aug 2018 – Oct 2025',
      'Jan 2018 – Jun 2018',
      'May 2015 – Dec 2017',
      'Oct 2025 – present',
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

describe("the reader's sheet", () => {
  const text = structuredClone(standInText(cv));
  text.identity.role.text = 'The role, translated';
  text.kept = text.kept.filter((label) => label !== 'Mentoring');
  text.labels.Mentoring = 'The label, translated';
  const rows = sheetRows(cv, text, words, { ...words, layout: { skipLink: 'The skip link, translated' } });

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
    expect(row('kept.TypeScript')).toMatchObject({ english: 'TypeScript', translated: KEPT_NOTE });
    expect(row('layout.skipLink')).toMatchObject({
      english: 'Skip to content',
      translated: 'The skip link, translated',
    });
  });

  it('is a page with a row for each line, every cell in its language, and room for a change', () => {
    const page = sheetPage(rows, { name: 'Spanish', lang: 'es' });
    expect(page).toMatch(/^<!doctype html>\n<html lang="en">/);
    expect(page.match(/<table>/g)).toHaveLength(1);
    expect(page).toContain('<th>Where</th><th>English</th><th>Spanish</th><th>Change to</th>');
    expect(page.match(/<tr><td lang="en">/g)).toHaveLength(rows.length);
    expect(page).toContain(
      '<tr><td lang="en">identity.role</td><td lang="en">Senior Frontend Engineer</td>' +
        '<td lang="es">The role, translated</td><td lang="es"></td></tr>',
    );
    // The note on a label that stays is written in English, for whoever reads the sheet.
    expect(page).toContain(
      '<tr><td lang="en">kept.TypeScript</td><td lang="en">TypeScript</td>' +
        `<td lang="en">${KEPT_NOTE}</td><td lang="es"></td></tr>`,
    );
  });

  it('shows a line as it is written, not as markup', () => {
    const rows = [{ path: 'x', english: 'A < B & "C"', translated: '<b>D</b>' }];
    const page = sheetPage(rows, { name: 'Spanish', lang: 'es' });
    expect(page).toContain('<td lang="en">A &lt; B &amp; "C"</td><td lang="es">&lt;b&gt;D&lt;/b&gt;</td>');
  });
});

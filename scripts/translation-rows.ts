/**
 * What the reader's sheet holds (`translation-sheet.ts`), as rows: every line of a language's text beside its English
 * one, made from the data so that it can't miss a line (translations spec §5). The unit tests read them too.
 */
import { localizeCv, shownCv, sourcedOf, type CvText, type LocalCv } from '../src/data/cv-text';
import { cvSchema, openToSchema, type Cv, type OpenTo } from '../src/data/schema';
import { wordsFor, type PageWords } from '../src/data/words';

export interface WordLeaf {
  path: string;
  value: string;
}

export interface SheetRow {
  path: string;
  english: string;
  translated: string;
}

/** What the sheet has in the language's place for a short label on the list of those that stay. */
export const KEPT_NOTE = 'stays as it is';

const STATUSES = cvSchema.shape.identity.shape.availability.shape.status.options;
/** Every set of what can be open: each alone, and together. */
const OPEN_TO_SETS = openToSchema.options
  .reduce<OpenTo[][]>((sets, one) => [...sets, ...sets.map((set) => [...set, one])], [[]])
  .filter((set) => set.length > 0);

/** What each function of a words file answers to every input the data can give it, each beside the input's name. */
function answers({ format, hero, portfolio }: PageWords, cv: LocalCv): Record<string, [input: string, answer: string][]> {
  const { name, location } = cv.identity;
  const open = OPEN_TO_SETS.map((openTo) => ({ openTo, input: openTo.join(' + ') }));
  const availability = STATUSES.flatMap((status) =>
    open.map(({ openTo, input }) => ({ status, openTo, input: `${status}, ${input}` })),
  );
  return {
    'format.period': [
      ...cv.experience.map(({ id, start, end }): [string, string] => [id, format.period(start, end)]),
      ['an open end', format.period(cv.experience[0]!.start, 'present')],
    ],
    'format.openTo': open.map(({ openTo, input }) => [input, format.openTo(openTo)]),
    'format.availabilityShort': availability.map(({ status, openTo, input }) => [
      input,
      format.availabilityShort(status, openTo),
    ]),
    'format.availabilityLine': availability.map(({ status, openTo, input }) => [
      input,
      format.availabilityLine(status, openTo, location.city, location.timezone),
    ]),
    'hero.portraitAlt': [['the name', hero.portraitAlt(name)]],
    'portfolio.stackLabel': cv.projects.map((project) => [project.id, portfolio.stackLabel(project.name)]),
  };
}

/**
 * Every string of a words file by its path, and every answer of its functions: "format.period(ctaima)". They come in the
 * order of the English file, whatever the order in this one, so two languages' leaves stand side by side.
 */
export function wordLeaves(words: PageWords, cv: LocalCv): WordLeaf[] {
  const answered = answers(words, cv);
  const walk = (value: unknown, english: unknown, path: string): WordLeaf[] => {
    if (typeof value === 'string') return [{ path, value }];
    if (typeof value === 'function') {
      const list = Object.hasOwn(answered, path) ? answered[path]! : undefined;
      if (!list) throw new Error(`${path} is a function that translation-rows.ts has no inputs for`);
      return list.map(([input, answer]) => ({ path: `${path}(${input})`, value: answer }));
    }
    return Object.entries(english as object).flatMap(([key, item]) =>
      walk((value as Record<string, unknown>)[key], item, path === '' ? key : `${path}.${key}`),
    );
  };
  return walk(words, wordsFor('en'), '');
}

/** The sheet's rows: every sentence for the CV data, every short label, every word of the pages. */
export function sheetRows(cv: Cv, text: CvText, english: PageWords, other: PageWords): SheetRow[] {
  const translated = wordLeaves(other, localizeCv(cv, text));
  return [
    ...sourcedOf(cv, text).map(({ path, english, sourced }) => ({ path, english, translated: sourced.text })),
    ...Object.entries(text.labels).map(([label, own]) => ({ path: `labels.${label}`, english: label, translated: own })),
    ...text.kept.map((label) => ({ path: `kept.${label}`, english: label, translated: KEPT_NOTE })),
    ...wordLeaves(english, shownCv(cv)).map(({ path, value }, at) => ({
      path,
      english: value,
      translated: translated[at]!.value,
    })),
  ];
}

const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** The sheet as a page of its own: one table, with an empty cell in each row for what the reader would change. */
export function sheetPage(rows: SheetRow[], { name, lang }: { name: string; lang: string }): string {
  const cell = (cellLang: string, text: string) => `<td lang="${cellLang}">${escaped(text)}</td>`;
  const body = rows.map(({ path, english, translated }) => {
    const translation = cell(translated === KEPT_NOTE ? 'en' : lang, translated);
    return `<tr>${cell('en', path)}${cell('en', english)}${translation}${cell(lang, '')}</tr>`;
  });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The site's text: English and ${name}</title>
<style>
body { margin: 1.5rem; font: 1rem/1.45 system-ui, sans-serif; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th, td { padding: 0.5rem; border: 1px solid #bbb; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
th { position: sticky; top: 0; background: #eee; }
th:first-child, td:first-child { width: 14%; font-size: 0.8rem; }
tr { break-inside: avoid; }
</style>
</head>
<body>
<table>
<thead>
<tr><th>Where</th><th>English</th><th>${name}</th><th>Change to</th></tr>
</thead>
<tbody>
${body.join('\n')}
</tbody>
</table>
</body>
</html>
`;
}

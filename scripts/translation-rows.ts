/**
 * What the reader's sheet holds (`translation-sheet.ts`), as rows: every line of a language's text beside its English
 * one, made from the data so that it can't miss a line (translations spec §5). The unit tests read them too.
 */
import { localizeCv, shownCv, sourcedOf, type HomeCvText, type TranslatedLocale } from '../src/data/cv-text';
import { cvSchema, openToSchema, type Cv, type OpenTo } from '../src/data/schema';
import { wordsFor, type BorrowedCvWords, type PageWords, type SiteWords } from '../src/data/words';
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from '../src/lib/locales';

export interface WordLeaf {
  path: string;
  value: string;
}

/** What the functions of a words file take from the CV data. A formal page's CV has all of it. */
export interface WordFacts {
  identity: { name: string; location: { city: string; timezone: string } };
  experience: { id: string; start: string; end: string }[];
  projects: { id: string; name: string }[];
}

export interface SheetRow {
  path: string;
  english: string;
  translated: string;
  /** Where a short label or a word of the pages is used. A sentence has none: it says enough by itself. */
  where?: string;
  /** A short label on the list of those that stay: its line reads as in English. */
  kept?: boolean;
}

/** Whose lines the sheet holds: a language with a CV of its own, or one that borrows the English CV. */
interface CvOwner {
  ownCv: boolean;
}

/**
 * The places a line is used in, as the sheet names them to its reader. "CV" is the CV page and its PDF: a language that
 * borrows the English one has none of its lines there.
 */
const placesInWords = (places: readonly string[], { ownCv }: CvOwner) =>
  places.filter((place) => ownCv || place !== 'CV').join(', ');

/** Where a short label is used, by the lists of the data it is on. */
function labelPlaces(cv: Cv, label: string, owner: CvOwner): string {
  const { identity, skillTags, skillGroups, education, languages } = cv;
  const { name, location } = identity;
  const { city, country } = location;
  const tag = skillTags.find(({ name }) => name === label);
  const inBoth = [
    name,
    city,
    ...skillGroups.flatMap((group) => [group.label, ...group.items]),
    ...education.flatMap(({ degree, institution }) => [degree, institution]),
    ...languages.flatMap(({ name, level }) => [name, level]),
  ].includes(label);
  const places = [
    ...(tag || inBoth ? ['home page'] : []),
    ...(inBoth || label === country ? ['CV'] : []),
    // What the home page tells search engines (`personJsonLd`).
    ...(label === name || label === city || (tag && tag.tier !== 'working') ? ['search results'] : []),
  ];
  return placesInWords(places, owner);
}

/**
 * Where the pages use their own words, by the part of the words file: each part, and what in it is used elsewhere. The
 * type asks for every part, so a new one says where it is used.
 */
const WORD_PLACES: Record<keyof PageWords | keyof BorrowedCvWords, readonly string[]> &
  Record<string, readonly string[]> = {
  languageNames: ['home page', 'CV'],
  format: ['home page', 'CV'],
  'format.status': ['CV'],
  'format.openTo': ['CV'],
  'format.availabilityShort': ['CV'],
  'format.availabilityLine': ['home page', 'link previews'],
  'format.tier': ['home page'],
  meta: ['search results', 'link previews'],
  'meta.sent': ['the page after a message is sent'],
  'meta.notSent': ['the page after a message fails'],
  layout: ['every page'],
  header: ['home page'],
  'header.languageLabel': ['home page', 'CV'],
  hero: ['home page'],
  'hero.write': ['home page', 'CV'],
  'hero.downloadCv': ['home page', 'CV'],
  portfolio: ['home page'],
  experience: ['home page'],
  skills: ['home page'],
  contact: ['contact form'],
  result: ['the pages after the contact form'],
  cv: ['CV'],
  links: ['home page', 'CV'],
  englishCv: ['home page'],
};

/** The place of the longest part of a word's path that has one: "hero.write", else "hero". */
export function wordPlace(path: string, owner: CvOwner): string {
  const parts = path.replace(/\(.*$/, '').split('.');
  for (; parts.length > 0; parts.pop()) {
    const part = parts.join('.');
    if (Object.hasOwn(WORD_PLACES, part)) return placesInWords(WORD_PLACES[part]!, owner);
  }
  // The type check asks for a new part's place, and the script that writes the sheet runs without one.
  throw new Error(`${path} is on the pages, and WORD_PLACES in translation-rows.ts doesn't say where`);
}

export const STATUSES = cvSchema.shape.identity.shape.availability.shape.status.options;
/** Every set of what can be open: each alone, and together. */
export const OPEN_TO_SETS = openToSchema.options
  .reduce<OpenTo[][]>((sets, one) => [...sets, ...sets.map((set) => [...set, one])], [[]])
  .filter((set) => set.length > 0);

/**
 * What each function of a words file answers to every input the data can give it, each beside the input's name. Two of
 * them are a CV page's, which only a language with a CV of its own has.
 */
function answers({ format, hero, portfolio }: SiteWords, cv: WordFacts): Record<string, [input: string, answer: string][]> {
  const { openTo: openToText, availabilityShort }: Partial<PageWords['format']> = format;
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
    ...(openToText && { 'format.openTo': open.map(({ openTo, input }) => [input, openToText(openTo)]) }),
    ...(availabilityShort && {
      'format.availabilityShort': availability.map(({ status, openTo, input }) => [
        input,
        availabilityShort(status, openTo),
      ]),
    }),
    'format.availabilityLine': availability.map(({ status, openTo, input }) => [
      input,
      format.availabilityLine(status, openTo, location.city, location.timezone),
    ]),
    'hero.portraitAlt': [['the name', hero.portraitAlt(name)]],
    'portfolio.stackLabel': cv.projects.map((project) => [project.id, portfolio.stackLabel(project.name)]),
  };
}

/**
 * What only a CV page shows, by its place in a words file (`CvPageWords`): a language that borrows the English CV has none
 * of it.
 */
export const CV_PAGE_WORDS = ['format.status', 'format.openTo', 'format.availabilityShort', 'meta.cv', 'cv'];

/** The English of the one thing that only such a language says. No English page does, so `words.en.ts` hasn't got it. */
const ENGLISH_CV: BorrowedCvWords = { englishCv: { note: ', in English' } };

/**
 * Every string of a words file by its path, and every answer of its functions: "format.period(ctaima)". They come in the
 * order of the English file, whatever the order in this one, and what a language says of the English CV comes last. A
 * word that the language should have and lacks stops it.
 */
export function wordLeaves(words: SiteWords & Partial<BorrowedCvWords>, cv: WordFacts): WordLeaf[] {
  const { englishCv, ...site } = words;
  const answered = answers(words, cv);
  const walk = (value: unknown, english: unknown, path: string): WordLeaf[] => {
    if (typeof value === 'string') return [{ path, value }];
    if (typeof value === 'function') {
      const list = Object.hasOwn(answered, path) ? answered[path]! : undefined;
      if (!list) throw new Error(`${path} is a function that translation-rows.ts has no inputs for`);
      return list.map(([input, answer]) => ({ path: `${path}(${input})`, value: answer }));
    }
    if (value === undefined) {
      if (englishCv && CV_PAGE_WORDS.includes(path)) return [];
      throw new Error(`${path} is among the English words, and this language has none`);
    }
    return Object.entries(english as object).flatMap(([key, item]) =>
      walk((value as Record<string, unknown>)[key], item, path === '' ? key : `${path}.${key}`),
    );
  };
  return [...walk(site, wordsFor('en'), ''), ...(englishCv ? walk({ englishCv }, ENGLISH_CV, '') : [])];
}

/** The English beside any language's words: all of the English file, and what a language says of the English CV. */
export function englishWordLeaves(cv: WordFacts, english: SiteWords = wordsFor('en')): WordLeaf[] {
  return wordLeaves({ ...english, ...ENGLISH_CV }, cv);
}

/** The sheet's rows: every sentence for the CV data, every short label, every word of the language's pages. */
export function sheetRows(cv: Cv, text: HomeCvText, english: SiteWords, other: SiteWords, owner: CvOwner): SheetRow[] {
  const englishWords = new Map(englishWordLeaves(shownCv(cv), english).map(({ path, value }) => [path, value]));
  return [
    ...sourcedOf(cv, text).map(({ path, english, sourced }) => ({ path, english, translated: sourced.text })),
    ...Object.entries(text.labels).map(([label, own]) => ({
      path: `labels.${label}`,
      english: label,
      translated: own,
      where: labelPlaces(cv, label, owner),
    })),
    ...text.kept.map((label) => ({
      path: `kept.${label}`,
      english: label,
      translated: label,
      where: labelPlaces(cv, label, owner),
      kept: true,
    })),
    ...wordLeaves(other, localizeCv(cv, text)).map(({ path, value }) => ({
      path,
      english: englishWords.get(path)!,
      translated: value,
      where: wordPlace(path, owner),
    })),
  ];
}

/** What the sheet says to its reader, in the reader's language and in English beside it. */
interface ReaderWords {
  /** For a preview, which shows the file and runs no script: the button would do nothing there. */
  noScript: string;
  /** What the file is, that every line may be changed, how to send the changes back. */
  intro: [what: string, change: string, send: string];
  copy: string;
  copied: string;
  /** Where the browser lets no page copy: the text stands selected under the button. */
  byHand: string;
  nothing: string;
}

const READER_IN_ENGLISH: ReaderWords = {
  noScript: "Open this file in a browser on a computer. The button doesn't work without it.",
  intro: [
    'This file holds all the text of the website, line by line: the English and, beside it, its translation.',
    'You may change any line, the short ones and those that say "stays as it is" too. Write your version in the "Change to" column, only on the lines you want to change; leave the others empty.',
    'When you are done, press "Copy my changes" and paste them into a message. This page saves nothing, so copy them before you close it.',
  ],
  copy: 'Copy my changes',
  copied: 'Copied. Paste them into a message.',
  byHand: 'Copy the text below and paste it into a message.',
  nothing: 'There are no changes yet.',
};

/** What the sheet says to each language's reader. The Ukrainian one speaks English. */
const READER: Record<Locale, ReaderWords> = {
  en: READER_IN_ENGLISH,
  es: {
    noScript: 'Abre este archivo en el navegador de un ordenador. Sin él, el botón no funciona.',
    intro: [
      'Este archivo contiene todo el texto del sitio web, línea por línea: el inglés y, al lado, su traducción.',
      'Puedes cambiar cualquier línea, también las cortas y las que dicen «stays as it is». Escribe tu versión en la columna «Change to», solo en las líneas que quieras cambiar; deja las demás en blanco.',
      'Cuando termines, pulsa «Copiar mis cambios» y pégalos en un mensaje. Esta página no guarda nada: copia los cambios antes de cerrarla.',
    ],
    copy: 'Copiar mis cambios',
    copied: 'Copiados. Pégalos en un mensaje.',
    byHand: 'Copia el texto de abajo y pégalo en un mensaje.',
    nothing: 'Todavía no hay cambios.',
  },
  uk: READER_IN_ENGLISH,
};

/** A row of the page, as its script reads it. */
interface ReadRow {
  row: string;
  path: string;
  now: string;
  change: string;
}

/**
 * The filled rows as plain text, to paste into a message. Each has its path beside its number, which shifts when the
 * data changes. A line break typed in becomes a space, since every line of the site is one line. It ships in the page as
 * its own source text, so it is self-contained: it uses nothing from outside its body, and names no function in it, which
 * tsx would wrap in a helper of its own.
 */
export function changesText(rows: ReadRow[]): string {
  return rows
    .filter(({ change }) => change.trim() !== '')
    .map(({ row, path, now, change }) => {
      const oneLine = change.trim().replace(/[ \t]*\n[ \t\n]*/g, ' ');
      return `Row ${row} (${path})\nNow: ${now}\nChange to: ${oneLine}`;
    })
    .join('\n\n');
}

/**
 * The page's script. The button copies the changes, and shows them selected, for a browser that refuses. It copies the
 * old way, by `execCommand`: `navigator.clipboard` may ask for a permission, or not be there, for a file opened from the
 * disk. Nothing else keeps the changes, so the browser asks before it closes the page while the fields hold some that
 * aren't what was last copied. Fields emptied again hold nothing to lose.
 */
const SCRIPT = `
const changesText = (${changesText});
const [button, output, said] = ['button', '#changes', '[role="status"]'].map((part) => document.querySelector(part));
const say = (name) => said.replaceChildren(document.querySelector('template[data-say="' + name + '"]').content.cloneNode(true));
const written = () => changesText([...document.querySelectorAll('tbody tr')].map(({ cells }) => ({
  row: cells[0].textContent,
  path: cells[1].querySelector('small').textContent,
  now: cells[3].textContent,
  change: cells[4].firstElementChild.value,
})));
let copied = '';
document.querySelector('table').addEventListener('input', () => {
  // What was copied before is out of date now.
  output.hidden = true;
  said.replaceChildren();
});
addEventListener('beforeunload', (event) => { if (!['', copied].includes(written())) event.preventDefault(); });
output.addEventListener('copy', () => { copied = output.value.slice(output.selectionStart, output.selectionEnd); });
button.addEventListener('click', () => {
  output.value = written();
  output.hidden = output.value === '';
  if (output.hidden) return say('nothing');
  output.select();
  say(document.execCommand('copy') ? 'copied' : 'byHand');
});
`;

const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** The sheet as a page of its own: one table, with a field in each row for what the reader would change. */
export function sheetPage(rows: SheetRow[], locale: TranslatedLocale): string {
  const { lang } = LOCALE_INFO[locale];
  const name = wordsFor(DEFAULT_LOCALE).languageNames[locale];
  const headings = ['Row', 'Where', 'English', name, 'Change to'];
  const cell = (cellLang: string, text: string) => `<td lang="${cellLang}">${escaped(text)}</td>`;
  const body = rows.map(({ path, english, translated, where, kept }, at) => {
    const place = where === undefined ? '' : `${where}${kept ? '; stays as it is' : ''}<br>`;
    const field = `<textarea lang="${lang}" aria-label="Row ${at + 1}, change to"></textarea>`;
    return (
      `<tr><td>${at + 1}</td><td>${place}<small>${escaped(path)}</small></td>${cell('en', english)}` +
      `${cell(kept ? 'en' : lang, translated)}<td>${field}</td></tr>`
    );
  });
  // In the reader's language, then in English: once where the two are one.
  const readers = READER[locale] === READER[DEFAULT_LOCALE] ? [DEFAULT_LOCALE] : [locale, DEFAULT_LOCALE];
  const both = (say: (words: ReaderWords, lang: string) => string) =>
    readers.map((one) => say(READER[one], LOCALE_INFO[one].lang));
  const says = (['copied', 'byHand', 'nothing'] as const).map((part) => {
    const lines = both((words, own) => `<span lang="${own}">${escaped(words[part])}</span>`);
    return `<template data-say="${part}">${lines.join(' ')}</template>`;
  });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>The site's text: English and ${name}</title>
<style>
body { margin: 1.5rem; font: 1rem/1.45 system-ui, sans-serif; }
p { max-width: 50rem; margin: 0 0 0.5rem; }
.intro { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(24rem, 100%), 1fr)); gap: 1rem 2rem; margin-bottom: 1.5rem; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th, td { padding: 0.5rem; border: 1px solid #bbb; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
th { position: sticky; top: 0; background: #eee; }
th:nth-child(1) { width: 2.5rem; }
th:nth-child(2) { width: 14%; }
small { color: #595959; }
textarea { box-sizing: border-box; width: 100%; min-height: 3.5rem; field-sizing: content; resize: vertical; font: inherit; }
tr { break-inside: avoid; }
.send { position: sticky; bottom: 0; padding: 0.75rem 0; border-top: 1px solid #bbb; background: #fff; }
.send button { padding: 0.5rem 1rem; font: inherit; }
/* A set height, a small one in a small window: the rows need the room more. */
#changes { height: min(8rem, 15vh); min-height: 0; margin-top: 0.75rem; field-sizing: fixed; }
/* Too narrow for five columns: a row is a block, its cells one under the other, each under its column's heading. */
@media (width < 44rem) {
  body { margin: 1rem; }
  thead { display: none; }
  table, tbody, tr, td { display: block; }
  tr { margin-bottom: 1rem; border: 1px solid #bbb; }
  td { border: 0; }
  td::before { display: block; color: #595959; font-size: 0.875rem; font-weight: 600; }
${headings.map((heading, at) => `  td:nth-child(${at + 1})::before { content: "${heading}"; }`).join('\n')}
}
</style>
</head>
<body>
<noscript>
${both(({ noScript }, own) => `<p lang="${own}">${escaped(noScript)}</p>`).join('\n')}
</noscript>
<div class="intro">
${both(({ intro }, own) => `<div lang="${own}">\n${intro.map((line) => `<p>${escaped(line)}</p>\n`).join('')}</div>`).join('\n')}
</div>
<table>
<thead>
<tr>${headings.map((heading) => `<th>${heading}</th>`).join('')}</tr>
</thead>
<tbody>
${body.join('\n')}
</tbody>
</table>
<div class="send">
<button type="button">${both(({ copy }, own) => `<span lang="${own}">${escaped(copy)}</span>`).join(' / ')}</button>
<span role="status"></span>
<textarea id="changes" readonly hidden aria-label="Your changes, to copy"></textarea>
</div>
${says.join('\n')}
<script>${SCRIPT}</script>
</body>
</html>
`;
}

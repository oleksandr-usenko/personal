/**
 * What the reader's sheet holds (`translation-sheet.ts`), as rows: every line of a language's text beside its English
 * one, made from the data so that it can't miss a line (translations spec §5). The unit tests read them too.
 */
import { localizeCv, shownCv, sourcedOf, type CvText, type LocalCv, type TranslatedLocale } from '../src/data/cv-text';
import { cvSchema, openToSchema, type Cv, type OpenTo } from '../src/data/schema';
import { wordsFor, type PageWords } from '../src/data/words';
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from '../src/lib/locales';

export interface WordLeaf {
  path: string;
  value: string;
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

/** Where a short label is used, by the lists of the data it is on. The CV is its page and its PDF. */
function labelPlaces({ identity, skillTags, skillGroups, education, languages }: Cv, label: string): string {
  const { city, country } = identity.location;
  const tag = skillTags.find(({ name }) => name === label);
  const inBoth = [
    city,
    ...skillGroups.flatMap((group) => [group.label, ...group.items]),
    ...education.flatMap(({ degree, institution }) => [degree, institution]),
    ...languages.flatMap(({ name, level }) => [name, level]),
  ].includes(label);
  const places = [
    ...(tag || inBoth ? ['home page'] : []),
    ...(inBoth || label === country ? ['CV'] : []),
    // What the home page tells search engines (`personJsonLd`).
    ...(label === city || (tag && tag.tier !== 'working') ? ['search results'] : []),
  ];
  return places.join(', ');
}

/**
 * Where the pages use their own words, by the part of the words file: each part, and what in it is used elsewhere. The
 * type asks for every part, so a new one says where it is used.
 */
const WORD_PLACES: Record<keyof PageWords, string> & Record<string, string> = {
  languageNames: 'home page, CV',
  format: 'home page, CV',
  'format.status': 'CV',
  'format.openTo': 'CV',
  'format.availabilityShort': 'CV',
  'format.availabilityLine': 'home page, link previews',
  'format.tier': 'home page',
  meta: 'search results, link previews',
  'meta.sent': 'the page after a message is sent',
  'meta.notSent': 'the page after a message fails',
  layout: 'every page',
  header: 'home page',
  'header.languageLabel': 'home page, CV',
  hero: 'home page',
  'hero.write': 'home page, CV',
  'hero.downloadCv': 'home page, CV',
  portfolio: 'home page',
  experience: 'home page',
  skills: 'home page',
  contact: 'contact form',
  result: 'the pages after the contact form',
  cv: 'CV',
  links: 'home page, CV',
};

/** The place of the longest part of a word's path that has one: "hero.write", else "hero". */
function wordPlace(path: string): string {
  const parts = path.replace(/\(.*$/, '').split('.');
  while (!Object.hasOwn(WORD_PLACES, parts.join('.'))) parts.pop();
  return WORD_PLACES[parts.join('.')]!;
}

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
    ...Object.entries(text.labels).map(([label, own]) => ({
      path: `labels.${label}`,
      english: label,
      translated: own,
      where: labelPlaces(cv, label),
    })),
    ...text.kept.map((label) => ({
      path: `kept.${label}`,
      english: label,
      translated: label,
      where: labelPlaces(cv, label),
      kept: true,
    })),
    ...wordLeaves(english, shownCv(cv)).map(({ path, value }, at) => ({
      path,
      english: value,
      translated: translated[at]!.value,
      where: wordPlace(path),
    })),
  ];
}

/** What the sheet says to its reader, in the reader's language and in English beside it. */
interface ReaderWords {
  /** What the file is, that every line may be changed, how to send the changes back. */
  intro: [what: string, change: string, send: string];
  copy: string;
  copied: string;
  /** Where the browser lets no page copy: the text stands selected under the button. */
  byHand: string;
  nothing: string;
}

const READER: Record<Locale, ReaderWords> = {
  en: {
    intro: [
      'This file holds all the text of the website, line by line: the English and, beside it, its translation.',
      'You may change any line, the short ones and those that say "stays as it is" too. Write your version under "Change to", and leave the rest empty.',
      'When you are done, press "Copy my changes" and paste them into a message. This page saves nothing, so copy them before you close it.',
    ],
    copy: 'Copy my changes',
    copied: 'Copied. Paste it into a message.',
    byHand: 'Copy the text below and paste it into a message.',
    nothing: 'There are no changes yet.',
  },
  es: {
    intro: [
      'Este archivo contiene todo el texto del sitio web, línea por línea: el inglés y, al lado, su traducción.',
      'Puedes cambiar cualquier línea, también las cortas y las que dicen "stays as it is". Escribe tu versión en la columna "Change to" y deja vacías las demás.',
      'Cuando termines, pulsa "Copiar mis cambios" y pégalos en un mensaje. Esta página no guarda nada: copia los cambios antes de cerrarla.',
    ],
    copy: 'Copiar mis cambios',
    copied: 'Copiado. Pégalo en un mensaje.',
    byHand: 'Copia el texto de abajo y pégalo en un mensaje.',
    nothing: 'Todavía no hay cambios.',
  },
};

/** A row of the page, as its script reads it. */
interface ReadRow {
  row: string;
  now: string;
  change: string;
}

/**
 * The filled rows as plain text, to paste into a message. It ships in the page as its own source text, so it is
 * self-contained: it uses nothing from outside its body.
 */
export function changesText(rows: ReadRow[]): string {
  return rows
    .filter(({ change }) => change.trim() !== '')
    .map(({ row, now, change }) => `Row ${row}\nNow: ${now}\nChange to: ${change.trim()}`)
    .join('\n\n');
}

/**
 * The page's script. The button copies the changes, and shows them selected, for a browser that refuses. It copies the
 * old way, by `execCommand`: `navigator.clipboard` may ask for a permission, or not be there, for a file opened from the
 * disk. The browser asks before it closes the page on changes that weren't copied, since nothing else keeps them.
 */
const SCRIPT = `
const changesText = (${changesText});
const [button, output, said] = ['button', '#changes', '[role="status"]'].map((part) => document.querySelector(part));
const say = (name) => said.replaceChildren(document.querySelector('template[data-say="' + name + '"]').content.cloneNode(true));
let uncopied = false;
document.querySelector('table').addEventListener('input', () => {
  uncopied = true;
  // What was copied before is out of date now.
  output.hidden = true;
  said.replaceChildren();
});
addEventListener('beforeunload', (event) => { if (uncopied) event.preventDefault(); });
output.addEventListener('copy', () => { uncopied = false; });
button.addEventListener('click', () => {
  const rows = [...document.querySelectorAll('tbody tr')].map(({ cells }) => ({
    row: cells[0].textContent,
    now: cells[3].textContent,
    change: cells[4].firstElementChild.value,
  }));
  output.value = changesText(rows);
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
  const cell = (cellLang: string, text: string) => `<td lang="${cellLang}">${escaped(text)}</td>`;
  const body = rows.map(({ path, english, translated, where, kept }, at) => {
    const place = where === undefined ? '' : `${where}${kept ? '; stays as it is' : ''}<br>`;
    const field = `<textarea lang="${lang}" aria-label="Row ${at + 1}, change to"></textarea>`;
    return (
      `<tr><td>${at + 1}</td><td>${place}<small>${escaped(path)}</small></td>${cell('en', english)}` +
      `${cell(kept ? 'en' : lang, translated)}<td>${field}</td></tr>`
    );
  });
  const both = (say: (words: ReaderWords, lang: string) => string) =>
    [locale, DEFAULT_LOCALE].map((one) => say(READER[one], LOCALE_INFO[one].lang));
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
#changes { min-height: 8rem; max-height: 30vh; margin-top: 0.75rem; }
</style>
</head>
<body>
<div class="intro">
${both(({ intro }, own) => `<div lang="${own}">\n${intro.map((line) => `<p>${escaped(line)}</p>\n`).join('')}</div>`).join('\n')}
</div>
<table>
<thead>
<tr><th>Row</th><th>Where</th><th>English</th><th>${name}</th><th>Change to</th></tr>
</thead>
<tbody>
${body.join('\n')}
</tbody>
</table>
<div class="send">
<button type="button">${both(({ copy }, own) => `<span lang="${own}">${escaped(copy)}</span>`).join(' / ')}</button>
<span role="status"></span>
<textarea id="changes" readonly hidden aria-label="${escaped(READER[DEFAULT_LOCALE].copy)}"></textarea>
</div>
${says.join('\n')}
<script>${SCRIPT}</script>
</body>
</html>
`;
}

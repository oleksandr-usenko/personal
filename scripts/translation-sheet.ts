/**
 * Writes the sheet a language's reader works from: all its text beside the English, a row for each line, with room for
 * what they would change (translations spec §5). It lands in .tmp/translations/<locale>.html, which stays out of git.
 *   pnpm exec tsx scripts/translation-sheet.ts <locale>
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { cv } from '../src/data/cv';
import { CV_TEXTS, type CvText, type TranslatedLocale } from '../src/data/cv-text';
import { wordsFor } from '../src/data/words';
import { LOCALE_INFO, type LocaleInfo } from '../src/lib/locales';
import { sheetPage, sheetRows } from './translation-rows';

const [asked = ''] = process.argv.slice(2);
if (!Object.hasOwn(CV_TEXTS, asked)) {
  const translated = Object.keys(CV_TEXTS).join(', ') || 'none yet';
  console.error(`Name a language the site is translated into (${translated}), not "${asked}".`);
  process.exit(1);
}
const locale = asked as TranslatedLocale;
const text: CvText = CV_TEXTS[locale];
const { lang }: LocaleInfo = LOCALE_INFO[locale];
const english = wordsFor('en');

const rows = sheetRows(cv, text, english, wordsFor(locale));
const file = `.tmp/translations/${locale}.html`;
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, sheetPage(rows, { name: english.languageNames[locale], lang }));
console.log(`${rows.length} rows written to ${file}`);

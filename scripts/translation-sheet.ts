/**
 * Writes the sheet a language's reader works from: all its text beside the English, a row for each line, with a field for
 * what they would change and a button that copies the changes (translations spec §5). It is one file that needs no
 * network, .tmp/translations/<locale>.html, which stays out of git.
 *   pnpm exec tsx scripts/translation-sheet.ts <locale>
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { cv } from '../src/data/cv';
import { CV_TEXTS, type HomeCvText, type TranslatedLocale } from '../src/data/cv-text';
import { wordsFor } from '../src/data/words';
import { ownsCv } from '../src/lib/locales';
import { sheetPage, sheetRows } from './translation-rows';

const [asked = ''] = process.argv.slice(2);
if (!Object.hasOwn(CV_TEXTS, asked)) {
  const translated = Object.keys(CV_TEXTS).join(', ') || 'none yet';
  console.error(`Name a language the site is translated into (${translated}), not "${asked}".`);
  process.exit(1);
}
const locale = asked as TranslatedLocale;
const text: HomeCvText = CV_TEXTS[locale];

const rows = sheetRows(cv, text, wordsFor('en'), wordsFor(locale), { ownCv: ownsCv(locale) });
const file = `.tmp/translations/${locale}.html`;
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, sheetPage(rows, locale));
console.log(`${rows.length} rows written to ${file}`);

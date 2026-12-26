/**
 * The CV PDFs (translations spec §9): one for each language with a CV of its own, printed from its page into this file
 * under `public/`. `render-assets.ts` prints each, and `check-assets-current.ts` compares each.
 */
import { LOCALE_INFO, LOCALES, type Locale } from '../src/lib/locales';

export const CV_PDFS: readonly { locale: Locale; page: string; file: string }[] = LOCALES.filter(
  (locale) => LOCALE_INFO[locale].ownCv,
).map((locale) => ({ locale, page: LOCALE_INFO[locale].cv, file: LOCALE_INFO[locale].pdf.slice(1) }));

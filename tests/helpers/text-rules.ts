/**
 * What a language's text is held to (translations spec §5). The languages go by a plain string, so that a text can be
 * checked before its language is on the site's list.
 */
export interface TextRules {
  /** The sign before a decimal part. */
  decimal: ',' | '.';
  /** The units that a no-break space parts from their number, and those that stand right after it. */
  spacedUnits: readonly string[];
  tightUnits: readonly string[];
  /** The paths of the sentences, then of the page words, that read as in English on purpose. */
  same: readonly string[];
  /** In a language of another alphabet: what it writes in Latin letters besides the names the data keeps. */
  latinAllowed?: readonly string[];
}

export const TEXT_RULES: Record<string, TextRules> = {
  es: {
    decimal: ',',
    spacedUnits: ['%', 's', 'MB', 'kB'],
    tightUnits: [],
    same: [
      ...['identity.role', 'experience.ctaima.title', 'experience.datacave.title', 'experience.cleveroad.title'],
      ...['header.portfolio', 'header.cv', 'portfolio.title', 'cv.navLabel', 'cv.sections.portfolio', 'cv.stack'],
    ],
  },
  uk: {
    decimal: ',',
    // Cyrillic letters, the look-alikes of the Latin ones included.
    spacedUnits: ['с', 'МБ', 'кБ'],
    tightUnits: ['%'],
    same: [
      ...['identity.role', 'experience.ctaima.title', 'experience.datacave.title', 'experience.cleveroad.title'],
      ...['header.cv', 'links.emailAt'],
    ],
    latinAllowed: [
      // Job titles, and a company by the short form of its name.
      ...['Senior Frontend Engineer', 'Senior Frontend Developer', 'Frontend Developer', 'Frontend Tech Lead', 'Tech Lead'],
      'Datacave',
      // What the trade writes in Latin letters.
      ...['B2B', 'B2B SaaS', 'JS', 'LCP', 'UX', 'API', 'App Store', 'Core Web Vitals', 'PagerDuty'],
      ...['Architecture Decision Record', 'ADR', 'WCAG', 'GDPR', 'DPIA'],
      // The pages' own: the CV, its file, the time zone, the two modes, and what stands for the "@".
      ...['CV', 'PDF', 'CET', 'Formal', 'Fantasy', '[at]'],
    ],
  },
};

/**
 * Matches one of these words where it stands whole. `\b` would do in English only: it takes "ñ" and every Cyrillic letter
 * for the end of a word. `words` is the source of a pattern.
 */
export function wholeWord(words: string, flags = 'u'): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, flags);
}

/** What would claim an audience for Lessonberg, as `cv-data.test.ts` has it for English. */
export const TRACTION: Record<string, RegExp> = {
  es: wholeWord('usuari[oa]s?|(?:usad|utilizad)[oa]s? por|lo usan|clientes?', 'iu'),
  uk: wholeWord('користувач\\p{L}*|клієнт\\p{L}*|користуються|використовують', 'iu'),
};

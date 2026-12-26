/**
 * The site's languages and each one's addresses (translations spec §2). The parts that every language renders read them
 * from here. English comes first and is the default. No import from Astro, so scripts and tests can read it too.
 */
export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export interface LocaleInfo {
  /** What the language switch shows, in Latin letters only, so no page needs another alphabet's font (§3). */
  code: string;
  /** `<html lang>` and `hreflang`. */
  lang: string;
  ogLocale: string;
  home: string;
  /** The CV page this language's readers get. */
  cv: string;
  /** Whether that page is in this language: a language without a CV of its own leads to the English one. */
  ownCv: boolean;
  pdf: string;
  /** The PDF's name once downloaded. */
  pdfName: string;
  /** The page that is screenshotted into `ogImage`, the social image. */
  ogPage: string;
  ogImage: string;
  contactSent: string;
  contactError: string;
}

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  en: {
    code: 'EN',
    lang: 'en',
    ogLocale: 'en_US',
    home: '/',
    cv: '/cv',
    ownCv: true,
    pdf: '/oleksandr-usenko-cv.pdf',
    pdfName: 'Oleksandr_Usenko_CV.pdf',
    ogPage: '/og/home',
    ogImage: '/og/home.png',
    contactSent: '/contact/sent',
    contactError: '/contact/error',
  },
  es: {
    code: 'ES',
    lang: 'es',
    ogLocale: 'es_ES',
    home: '/es',
    cv: '/es/cv',
    ownCv: true,
    pdf: '/oleksandr-usenko-cv-es.pdf',
    pdfName: 'Oleksandr_Usenko_CV_ES.pdf',
    ogPage: '/og/home-es',
    ogImage: '/og/home-es.png',
    contactSent: '/es/contact/sent',
    contactError: '/es/contact/error',
  },
};

/** Every language's home page, in the order of `LOCALES`. */
export const HOME_PATHS: readonly string[] = LOCALES.map((locale) => LOCALE_INFO[locale].home);

/** Whether a value names a language on the list. An inherited name ("toString") is none. */
export function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value);
}

/** The address of a section of a language's home page, from any page: "/#contact". */
export function sectionHref(locale: Locale, id: string): string {
  return `${LOCALE_INFO[locale].home}#${id}`;
}

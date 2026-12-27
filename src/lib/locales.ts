/**
 * The site's languages and each one's addresses (translations spec §2). The parts that every language renders read them
 * from here. English comes first and is the default. No import from Astro, so scripts and tests can read it too.
 */
export const LOCALES = ['en', 'es', 'uk'] as const;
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
  /** The alphabet its pages are set in, by which the layout picks their fonts (§7). */
  fonts: 'latin' | 'cyrillic';
}

/** Each value as it is written, so that a type can tell a language with a CV of its own from one that borrows. */
export const LOCALE_INFO = {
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
    fonts: 'latin',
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
    fonts: 'latin',
  },
  uk: {
    code: 'UA',
    lang: 'uk',
    ogLocale: 'uk_UA',
    home: '/uk',
    cv: '/cv',
    ownCv: false,
    pdf: '/oleksandr-usenko-cv.pdf',
    pdfName: 'Oleksandr_Usenko_CV.pdf',
    ogPage: '/og/home-uk',
    ogImage: '/og/home-uk.png',
    contactSent: '/uk/contact/sent',
    contactError: '/uk/contact/error',
    fonts: 'cyrillic',
  },
} as const satisfies Record<Locale, LocaleInfo>;

/** The languages with a CV page of their own. */
export type CvLocale = { [L in Locale]: (typeof LOCALE_INFO)[L]['ownCv'] extends true ? L : never }[Locale];

/** Whether a language has a CV page of its own. `infos` is for tests, here and in `cvLink`. */
export function ownsCv(locale: Locale, infos: Record<string, LocaleInfo> = LOCALE_INFO): locale is CvLocale {
  return infos[locale]!.ownCv;
}

export const CV_LOCALES: readonly CvLocale[] = LOCALES.filter((locale) => ownsCv(locale));

/** Where a page's links to the CV lead: its language's own, or the English one, named as English. */
export function cvLink(
  locale: Locale,
  infos: Record<string, LocaleInfo> = LOCALE_INFO,
): { href: string; pdf: string; pdfName: string; hreflang?: 'en' } {
  const own = ownsCv(locale, infos);
  const { cv, pdf, pdfName } = infos[own ? locale : DEFAULT_LOCALE]!;
  return { href: cv, pdf, pdfName, ...(!own && { hreflang: 'en' }) };
}

/** Every language's home page, in the order of `LOCALES`. */
export const HOME_PATHS: readonly string[] = LOCALES.map((locale) => LOCALE_INFO[locale].home);

/** The pages that exist in more than one language. */
export type TranslatedPage = 'home' | 'cv';

/**
 * The languages a page exists in, each with its address, then `x-default`, which is English's: what each page of the set
 * names in its head, itself included (translations spec §8). Only a language with a CV of its own has a CV page.
 */
export function alternates(page: TranslatedPage): { hreflang: string; path: string }[] {
  const locales = page === 'home' ? LOCALES : CV_LOCALES;
  return [
    ...locales.map((locale) => ({ hreflang: LOCALE_INFO[locale].lang, path: LOCALE_INFO[locale][page] })),
    { hreflang: 'x-default', path: LOCALE_INFO[DEFAULT_LOCALE][page] },
  ];
}

/** Whether a value names a language on the list. An inherited name ("toString") is none. */
export function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value);
}

/** The address of a section of a language's home page, from any page: "/#contact". */
export function sectionHref(locale: Locale, id: string): string {
  return `${LOCALE_INFO[locale].home}#${id}`;
}

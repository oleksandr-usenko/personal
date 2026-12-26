/**
 * The main site's pages in every language, for whatever checks or measures the build: `check-build.ts`, and the list of
 * Lighthouse's addresses (`lighthouse-budgets.test.ts`). They come from the languages' own list, so a new language's
 * pages are held to the same limits without another line here.
 */
import { HOME_PATHS, LOCALE_INFO, LOCALES } from '../src/lib/locales';

/** Every language's home page. */
export const HOME_PAGES = HOME_PATHS;

/** The CV page of each language that has a CV of its own; the others lead to the English one. */
export const CV_PAGES: readonly string[] = LOCALES.filter((locale) => LOCALE_INFO[locale].ownCv).map(
  (locale) => LOCALE_INFO[locale].cv,
);

/** All of them, language by language: exactly what the sitemap lists. */
export const INDEXED_PAGES: readonly string[] = LOCALES.flatMap((locale) => {
  const { home, cv, ownCv } = LOCALE_INFO[locale];
  return ownCv ? [home, cv] : [home];
});

/**
 * The address Lighthouse asks for. LHCI's server answers a page built as a folder with a redirect to the address with a
 * slash at its end, which Vercel doesn't do. In ADR 3's forced case that round trip alone takes a home page over its LCP
 * budget, so a home page is asked for with the slash. A CV page has room for it and is asked for as visitors do.
 */
export function lighthouseUrl(path: string): string {
  const slash = HOME_PAGES.includes(path) && !path.endsWith('/') ? '/' : '';
  return `http://localhost${path}${slash}`;
}

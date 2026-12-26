import type { Cv } from '../data/schema';

export const SITE_URL = 'https://oleksandr-usenko.com';

const LANGUAGE_CODES: Record<string, string> = {
  English: 'en',
  Spanish: 'es',
  Ukrainian: 'uk',
  Russian: 'ru',
};

/** schema.org Person for the home page. Deliberately carries no email or phone. */
export function personJsonLd(cv: Pick<Cv, 'identity' | 'languages' | 'skillTags'>): object {
  const { identity } = cv;
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: identity.name,
    jobTitle: identity.role,
    url: identity.links.website,
    address: {
      '@type': 'PostalAddress',
      addressLocality: identity.location.city,
      addressCountry: identity.location.countryCode,
    },
    sameAs: [identity.links.linkedin, identity.links.github],
    knowsLanguage: cv.languages.map((l) => LANGUAGE_CODES[l.name] ?? l.name),
    knowsAbout: cv.skillTags.filter((t) => t.tier !== 'working').map((t) => t.name),
  };
}

/** Absolute URL for a page path. Pages have no trailing slash (`trailingSlash: 'never'`), except the root. */
export function canonicalUrl(path: string): string {
  const trimmed = path.replace(/\/+$/, '');
  return `${SITE_URL}${trimmed === '' ? '/' : trimmed}`;
}

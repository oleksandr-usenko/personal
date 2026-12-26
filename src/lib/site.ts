import type { LocalCv } from '../data/cv-text';
import type { Cv } from '../data/schema';

export const SITE_URL = 'https://oleksandr-usenko.com';

const LANGUAGE_CODES: Record<string, string> = {
  English: 'en',
  Spanish: 'es',
  Ukrainian: 'uk',
  Russian: 'ru',
};

/**
 * schema.org Person for a home page, in its language: the role and the skills as `local` words them. The spoken languages
 * are codes, looked up by the names `english` has for them. Deliberately carries no email or phone.
 */
export function personJsonLd(local: LocalCv, english: Cv): object {
  const { identity } = local;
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
    knowsLanguage: english.languages.map((l) => LANGUAGE_CODES[l.name] ?? l.name),
    knowsAbout: local.skillTags.filter((t) => t.tier !== 'working').map((t) => t.name),
  };
}

/** Absolute URL for a page path. Pages have no trailing slash (`trailingSlash: 'never'`), except the root. */
export function canonicalUrl(path: string): string {
  const trimmed = path.replace(/\/+$/, '');
  return `${SITE_URL}${trimmed === '' ? '/' : trimmed}`;
}

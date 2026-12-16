export const SITE_URL = 'https://oleksandr-usenko.com';

/** Absolute URL for a page path. Pages have no trailing slash (`trailingSlash: 'never'`), except the root. */
export function canonicalUrl(path: string): string {
  const trimmed = path.replace(/\/+$/, '');
  return `${SITE_URL}${trimmed === '' ? '/' : trimmed}`;
}

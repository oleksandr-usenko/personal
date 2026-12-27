import { describe, expect, it } from 'vitest';
import { CV_PAGES, HOME_PAGES, INDEXED_PAGES, lighthouseUrl } from '../../scripts/build-pages';

describe('the pages the build is checked for', () => {
  it('are every home page, and the CV pages of the languages that have a CV of their own', () => {
    expect(HOME_PAGES).toEqual(['/', '/es', '/uk']);
    expect(CV_PAGES).toEqual(['/cv', '/es/cv']);
  });

  it('are in the sitemap all together, language by language', () => {
    expect(INDEXED_PAGES).toEqual(['/', '/cv', '/es', '/es/cv', '/uk']);
  });

  it('go to Lighthouse by address, a home page built as a folder with a slash (ADR 3)', () => {
    expect(lighthouseUrl('/')).toBe('http://localhost/');
    expect(lighthouseUrl('/es')).toBe('http://localhost/es/');
    expect(lighthouseUrl('/uk')).toBe('http://localhost/uk/');
    expect(lighthouseUrl('/cv')).toBe('http://localhost/cv');
    expect(lighthouseUrl('/es/cv')).toBe('http://localhost/es/cv');
  });
});

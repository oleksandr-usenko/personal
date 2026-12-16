import { describe, expect, it } from 'vitest';
import { SITE_URL, canonicalUrl } from '../../src/lib/site';

describe('canonicalUrl', () => {
  it('joins the site URL and a path, without a trailing slash except at the root', () => {
    expect(SITE_URL).toBe('https://oleksandr-usenko.com');
    expect(canonicalUrl('/')).toBe('https://oleksandr-usenko.com/');
    expect(canonicalUrl('/cv')).toBe('https://oleksandr-usenko.com/cv');
    expect(canonicalUrl('/cv/')).toBe('https://oleksandr-usenko.com/cv');
  });
});

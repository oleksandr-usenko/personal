import { describe, expect, it } from 'vitest';
import { CV_PDFS } from '../../scripts/cv-pdfs';
import { SOCIAL_IMAGES } from '../../scripts/social-images';

// What `pnpm assets` renders and `pnpm check:assets` compares. Both lists follow the languages' own (`locales.ts`), so
// they are written out here: a file that falls off its list would no longer be checked, and nothing would say so.

describe('the generated files', () => {
  it('are a CV PDF for each language with a CV of its own', () => {
    expect(CV_PDFS).toEqual([
      { locale: 'en', page: '/cv', file: 'oleksandr-usenko-cv.pdf' },
      { locale: 'es', page: '/es/cv', file: 'oleksandr-usenko-cv-es.pdf' },
    ]);
  });

  it("are each language's social image, then the character sheet's", () => {
    expect(SOCIAL_IMAGES).toEqual([
      { page: '/og/home', file: 'og/home.png' },
      { page: '/og/home-es', file: 'og/home-es.png' },
      { page: '/og/home-uk', file: 'og/home-uk.png' },
      { page: '/og/fantasy', file: 'og/fantasy.png' },
    ]);
  });
});

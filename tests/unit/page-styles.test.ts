import { describe, expect, it } from 'vitest';
import { stylesOf } from '../../scripts/page-styles';

describe('stylesOf', () => {
  it("finds a page's inline styles and its stylesheets, and no other link", () => {
    const html = [
      '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
      '<style>.a{color:red}</style>',
      '<link rel="stylesheet" href="/_astro/a.css">',
    ].join('');

    expect(stylesOf(html)).toEqual({ inline: ['.a{color:red}'], hrefs: ['/_astro/a.css'] });
  });
});

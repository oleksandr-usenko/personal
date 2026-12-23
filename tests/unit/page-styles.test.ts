import { describe, expect, it } from 'vitest';
import { colorMixesOf, stylesOf } from '../../scripts/page-styles';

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

describe('colorMixesOf', () => {
  it('finds every mix whole, with the variables inside it', () => {
    const css =
      '.a{background:linear-gradient(color-mix(in srgb,var(--gold) 30%,transparent),red);color:var(--x)}' +
      '.b{color:color-mix(in srgb,red,blue)}/* a color-mix(in srgb, red, blue) in a comment */';

    expect(colorMixesOf(css)).toEqual(['color-mix(in srgb,var(--gold) 30%,transparent)', 'color-mix(in srgb,red,blue)']);
  });
});

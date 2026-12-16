import { describe, expect, it } from 'vitest';
import { importsOf, scriptsOf } from '../../scripts/js-budget';

describe('importsOf', () => {
  it('finds static imports and re-exports as Vite writes them', () => {
    expect(importsOf('import{a as b}from"./x.js";import"./side.js";export*from"/_astro/y.js";')).toEqual([
      './x.js',
      './side.js',
      '/_astro/y.js',
    ]);
  });

  it('finds dynamic imports, quoted or in backticks', () => {
    // Vite's minifier writes a lazy chunk's import with backticks.
    expect(importsOf('const m=await import(`./big.B-dSrTX7.js`);import("./lazy.js")')).toEqual([
      './big.B-dSrTX7.js',
      './lazy.js',
    ]);
  });
});

describe('scriptsOf', () => {
  it('skips JSON-LD and finds inline scripts, script files and what an island loads', () => {
    const html = [
      '<script type="application/ld+json">{"@type":"Person"}</script>',
      '<script type="module">console.log(1)</script>',
      '<script type="module" src="/_astro/a.js"></script>',
      '<astro-island uid="x" component-url="/_astro/Sheet.js" renderer-url="/_astro/client.js" before-hydration-url="">',
      '</astro-island>',
    ].join('');

    expect(scriptsOf(html)).toEqual({
      inline: ['console.log(1)'],
      srcs: ['/_astro/a.js', '/_astro/Sheet.js', '/_astro/client.js'],
    });
  });
});

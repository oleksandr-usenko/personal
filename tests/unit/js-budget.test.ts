import { describe, expect, it } from 'vitest';
import { fantasyFiles, gzipBytes, importsOf, reachable, scriptsOf } from '../../scripts/js-budget';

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
      renderers: ['/_astro/client.js'],
    });
  });
});

describe('reachable', () => {
  const files: Record<string, string> = {
    '/_astro/Sheet.js': 'import"./react.js";',
    '/_astro/client.js': 'import"./react.js";import"./dom.js";',
    '/_astro/react.js': '',
    '/_astro/dom.js': '',
  };
  const read = (path: string) => {
    const source = files[path];
    if (source === undefined) throw new Error(`${path} is not in the fixture`);
    return source;
  };

  it('follows imports from the entries it is given', () => {
    expect([...reachable(['/_astro/client.js'], read).keys()].sort()).toEqual([
      '/_astro/client.js',
      '/_astro/dom.js',
      '/_astro/react.js',
    ]);
    expect([...reachable(['/_astro/Sheet.js'], read).keys()].sort()).toEqual(['/_astro/Sheet.js', '/_astro/react.js']);
  });

  it('returns each file with its source', () => {
    expect(reachable(['/_astro/Sheet.js'], read).get('/_astro/Sheet.js')).toBe('import"./react.js";');
  });

  it('reaches nothing from no entries, as on a page without an island', () => {
    expect(reachable([], read).size).toBe(0);
  });
});

describe('gzipBytes', () => {
  it('sums gzipped sizes', () => {
    expect(gzipBytes(['a'.repeat(10_000)])).toBeLessThan(100);
    expect(gzipBytes(['a'.repeat(10_000), 'a'.repeat(10_000)])).toBe(2 * gzipBytes(['a'.repeat(10_000)]));
    expect(gzipBytes([])).toBe(0);
  });
});

describe('fantasyFiles', () => {
  it('names a script file whose content mentions fantasy mode, in any case', () => {
    const files = new Map([
      ['/_astro/contact-form.js', 'const forms={Fantasy:"/x"};'],
      ['/_astro/email-link.js', 'link()'],
    ]);
    expect(fantasyFiles(files)).toEqual(['/_astro/contact-form.js']);
  });

  it('names a script file whose path alone mentions it', () => {
    expect(fantasyFiles(new Map([['/_astro/fantasy-tabs.js', 'tabs()']]))).toEqual(['/_astro/fantasy-tabs.js']);
  });

  it('names nothing in a clean set', () => {
    expect(fantasyFiles(new Map([['/_astro/contact-form.js', 'send()']]))).toEqual([]);
  });
});

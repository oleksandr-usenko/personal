import { describe, expect, it } from 'vitest';
import { earlyScriptFiles, gzipBytes, importsOf, lateScripts, reachable, scriptsOf } from '../../scripts/js-budget';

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

describe('the scripts that wait for the first paint', () => {
  // Beside them, a script file that doesn't wait and a template that has nothing to do with them, as on a home page.
  const html = [
    '<template id="haze-warm-up"><i class="slot"></i></template>',
    '<script type="module" src="/_astro/a.js"></script>',
    '<template id="late-scripts"><script type="module" src="/_astro/b.js"></script><script type="module">x()</script></template>',
    '<script type="module">y()</script>',
  ].join('');

  it('are the ones in the late template, files and inline', () => {
    expect(lateScripts(html)).toEqual([{ src: '/_astro/b.js' }, {}]);
    expect(lateScripts('<p>no template</p>')).toEqual([]);
  });

  it('leave the script files that load before it', () => {
    expect(earlyScriptFiles(html)).toEqual(['/_astro/a.js']);
    expect(earlyScriptFiles('<script type="module">x()</script>')).toEqual([]);
    // An inline script's import is a file too.
    expect(earlyScriptFiles('<script type="module">import"/_astro/c.js";x()</script>')).toEqual(['/_astro/c.js']);
  });

  it('count toward the JavaScript budget like any other', () => {
    expect(scriptsOf(html)).toEqual({ inline: ['x()', 'y()'], srcs: ['/_astro/a.js', '/_astro/b.js'], renderers: [] });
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

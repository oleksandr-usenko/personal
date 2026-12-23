import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { colorMixesOf, stylesOf } from '../../scripts/page-styles';
import type { Arrival } from '../../src/lib/mode-switch';

// The golden haze (site spec §7.1): its values, and where a page opts in to it.
const SRC = fileURLToPath(new URL('../../src', import.meta.url));
const HAZE = join(SRC, 'styles', 'haze.css');
const css = readFileSync(HAZE, 'utf8').replace(/\s+/g, ' ');

/** The bodies of the blocks that open with `prelude`, each up to the brace that closes it. */
function blocks(prelude: string): string[] {
  return css
    .split(prelude)
    .slice(1)
    .map((rest) => {
      const open = rest.indexOf('{');
      let depth = 0;
      for (let at = open; at < rest.length; at++) {
        if (rest[at] === '{') depth++;
        if (rest[at] === '}' && --depth === 0) return rest.slice(open + 1, at);
      }
      throw new Error(`"${prelude}" is never closed`);
    });
}

/** Every arrival that plays something: the type check fails when `Arrival` and this list differ. */
const ARRIVALS = Object.keys({
  'into-fantasy': true,
  'into-formal': true,
  'fantasy-tab': true,
} satisfies Record<Arrival, true>);

const count = (text: string) => text.split('@view-transition').length - 1;

describe('haze.css', () => {
  it('opts in only where motion is welcome', () => {
    const optIns = blocks('@view-transition');
    expect(optIns.length).toBeGreaterThan(0);
    for (const optIn of optIns) expect(optIn).toMatch(/navigation: auto\b/);
    const welcome = blocks('@media (prefers-reduced-motion: no-preference)');
    expect(welcome.reduce((sum, block) => sum + count(block), 0)).toBe(count(css));
  });

  it("uses the spec's values", () => {
    expect(css).toMatch(/blur\(22px\) sepia\(0?\.9\) saturate\(1\.8\) brightness\(1\.9\)/);
    expect(css).toMatch(/\b550ms ease-in\b(?!-)/);
    expect(css).toMatch(/\b650ms ease-out 300ms\b/);
    expect(css).toMatch(/\b450ms\b/);
    expect(css).toMatch(/blur\(12px\) sepia\(0?\.4\)/);
    // The glow, and the fade to the base at the screen's edges that keeps it from showing there as a gold rim.
    expect(css).toContain(
      '::view-transition { background: radial-gradient(circle at 50% 40%, #f6dc8e 0%, #b8954a 45%, #1b1e33 100%); ' +
        'box-shadow: inset 0 0 4rem 2.5rem #1b1e33; }',
    );
    expect(css).toContain('view-transition-name: mode-switch');
  });

  it('holds the haze at its start, with the arriving page drawn too faint to see', () => {
    const held = (page: 'old' | 'new') =>
      blocks(`html[data-hold]:active-view-transition-type(into-fantasy)::view-transition-${page}(root)`);
    expect(held('old')).toEqual([' animation-play-state: paused; ']);
    expect(held('new')).toEqual([' animation: none; opacity: 0.004; filter: var(--haze-steps); ']);
    // Every size of blur the haze passes through that needs a program of its own, then the haze's whole filter.
    const [, haze] = /filter: ([^;]+);/.exec(blocks('@keyframes haze-out')[0]!)!;
    const smaller = [0.1, 0.2, 0.3, 0.6, 1, 1.3, 2, 3, 4].map((px) => `blur(${px}px)`);
    expect(css).toContain(`:root { --haze-steps: ${smaller.join(' ')} ${haze}; }`);
  });

  it('plays nothing on a transition the script has not named', () => {
    // Without JavaScript, or when the script fails, both pages still opt in and the browser would play its own fade.
    const untyped = /html:active-view-transition:not\(:active-view-transition-type\(([^)]*)\)\)::view-transition-(\w+)\(\*\)/g;
    const rules = [...css.matchAll(untyped)];
    expect(rules.map((rule) => rule[2])).toEqual(['group', 'old', 'new']);
    for (const rule of rules) expect(rule[1]!.split(', ').sort()).toEqual([...ARRIVALS].sort());
    expect(css).toMatch(/fantasy-tab\)\)::view-transition-new\(\*\) \{ animation: none; \}/);
  });

  it('keeps the opt-in in this one file', () => {
    const others = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.(css|astro)$/.test(file))
      .map((file) => join(SRC, file))
      .filter((file) => file !== HAZE);
    expect(others.length).toBeGreaterThan(0);
    expect(others.filter((file) => readFileSync(file, 'utf8').includes('@view-transition'))).toEqual([]);
  });
});

describe('the warm-up on the home page', () => {
  it("keeps the warm-up's names and colors its own", () => {
    const file = join(SRC, 'components', 'HazeWarmUp.astro');
    const source = readFileSync(file, 'utf8');
    const styles = stylesOf(source).inline.join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

    // A name the site already styles changes how the sample is drawn, and the sheet's names are the sheet's.
    const classes = [
      ...[...source.matchAll(/\bclass="([^"]*)"/g)].flatMap((match) => match[1]!.split(/\s+/)),
      ...[...styles.matchAll(/\.([a-z][\w-]*)/gi)].map((match) => match[1]!),
    ];
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.filter((name) => !name.startsWith('hw-'))).toEqual([]);
    const others = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .filter((name) => /\.(css|astro|tsx?)$/.test(name))
      .map((name) => join(SRC, name))
      .filter((path) => path !== file);
    expect(others.filter((path) => readFileSync(path, 'utf8').includes('hw-'))).toEqual([]);

    // The build works out a mix of plain colors in advance, and the browser draws the result with another program.
    const mixes = colorMixesOf(styles);
    expect(mixes.length).toBeGreaterThan(0);
    expect(mixes.filter((mix) => !mix.includes('var('))).toEqual([]);
  });
});

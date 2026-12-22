import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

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
    for (const color of ['#f6dc8e', '#b8954a', '#1b1e33']) expect(css).toContain(color);
    expect(css).toContain('view-transition-name: mode-switch');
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

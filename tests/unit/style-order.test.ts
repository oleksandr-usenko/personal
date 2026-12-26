import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const STYLES = new URL('../../src/styles/', import.meta.url);

/** Splits on a character, but not inside brackets: `:is(a, b)` is one selector. */
function splitOutside(text: string, separator: string): string[] {
  const parts = [''];
  let depth = 0;
  for (const char of text) {
    if ('([{'.includes(char)) depth += 1;
    if (')]}'.includes(char)) depth -= 1;
    if (char === separator && depth === 0) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Every selector of a stylesheet with each property it sets, whatever media query or layer it sits in. */
function settingsOf(css: string): { selector: string; property: string }[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const settings: { selector: string; property: string }[] = [];
  const block = /([^{};]+)\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g;
  for (const [, before, body] of text.matchAll(block)) {
    const prelude = before!.trim();
    if (/^@(keyframes|font-face|property)/.test(prelude)) continue;
    if (prelude.startsWith('@')) settings.push(...settingsOf(body!));
    else
      for (const selector of splitOutside(prelude, ','))
        for (const declaration of splitOutside(body!, ';'))
          settings.push({ selector: selector.replace(/\s+/g, ' '), property: declaration.split(':')[0]!.trim() });
  }
  return settings;
}

/** Whether setting one property can undo the other: the same one, or a shorthand and one of its parts. */
function meet(a: string, b: string): boolean {
  const wide = (property: string) => (/^(top|right|bottom|left)$/.test(property) ? `inset-${property}` : property);
  const [one, other] = [wide(a), wide(b)];
  return one === other || one.startsWith(`${other}-`) || other.startsWith(`${one}-`);
}

const shared = settingsOf(readFileSync(new URL('base.css', STYLES), 'utf8'));
const clashesOf = (css: string) =>
  settingsOf(css)
    .filter(({ selector, property }) => shared.some((rule) => rule.selector === selector && meet(rule.property, property)))
    .map(({ selector, property }) => `${selector} { ${property} }`);

/**
 * Astro orders a page's stylesheets by the places of the imports that lead to them, so one more import can put base.css
 * on the other side of a page's own styles, and both orders are on the site today. That changes nothing as long as no
 * stylesheet sets again, with the same selector, what base.css sets: the later of the two would win.
 */
describe('the order of the stylesheets', () => {
  const files = readdirSync(STYLES).filter((file) => file.endsWith('.css') && file !== 'base.css');

  it.each(files)('cannot matter between base.css and %s', (file) => {
    expect(clashesOf(readFileSync(new URL(file, STYLES), 'utf8'))).toEqual([]);
  });

  it('would be seen if it did', () => {
    expect(clashesOf('@media print { a, .skip-link:focus { inset: 0; color: red } }')).toEqual(['.skip-link:focus { inset }']);
    expect(clashesOf('.skip-link { padding-left: 0 } p { margin-top: 1rem }')).toEqual([
      '.skip-link { padding-left }',
      'p { margin-top }',
    ]);
    expect(clashesOf('.theme-site .skip-link { padding: 0 } p { color: red }')).toEqual([]);
  });
});

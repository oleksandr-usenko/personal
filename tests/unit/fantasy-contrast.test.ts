import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The character sheet's colors (site spec §7.1) are tokens in fantasy.css's :root, and only there: text in any of them,
// a rarity's included, must stay readable on every surface it can sit on (WCAG 1.4.3), and frames must stay visible
// (WCAG 1.4.11). Epic on panel is 4.54:1, which is why rarity text never sits on anything lighter than the panel.
const css = readFileSync(new URL('../../src/styles/fantasy.css', import.meta.url), 'utf8');
const ROOT = /:root\s*\{([^}]*)\}/;

/** The custom properties declared in :root, by name, values lowercased. */
function rootTokens(): Record<string, string> {
  const block = ROOT.exec(css)?.[1];
  if (block === undefined) throw new Error('fantasy.css has no :root block');
  return Object.fromEntries(
    [...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [name!, value!.trim().toLowerCase()]),
  );
}

function token(name: string): string {
  const value = rootTokens()[`--${name}`];
  if (value === undefined || !/^#[0-9a-f]{6}$/.test(value)) {
    throw new Error(`--${name} is not a six-digit hex color in fantasy.css's :root`);
  }
  return value;
}

/** WCAG 2.x relative luminance of a #rrggbb color. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

/** `part` of one #rrggbb color over another, as `color-mix(in srgb, …)` and a see-through fill give it. */
function mix(color: string, over: string, part: number): string {
  const channels = [1, 3, 5].map((i) => {
    const [a, b] = [color, over].map((hex) => parseInt(hex.slice(i, i + 2), 16));
    return Math.round(a! * part + b! * (1 - part));
  });
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

const SURFACES = ['fz-base', 'fz-panel', 'fz-tooltip'];
const TEXT = [
  'fz-text',
  'fz-muted',
  'fz-gold',
  'fz-green',
  'rarity-legendary',
  'rarity-epic',
  'rarity-rare',
  'rarity-uncommon',
];

describe('the character sheet colors', () => {
  it('keeps text and every rarity readable', () => {
    for (const color of TEXT) {
      for (const surface of SURFACES) {
        expect(contrast(token(color), token(surface)), `${color} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps error text readable', () => {
    // The Guild invite's field errors sit on the panel; the base is checked too, as for every other text color.
    for (const surface of ['fz-panel', 'fz-base']) {
      expect(contrast(token('fz-error'), token(surface)), `fz-error on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps the current tab readable', () => {
    // Its gold words sit on a little of the same gold over the bar, which is a panel.
    const rule = /^\.fantasy-tabs a\[aria-current='page'\]\s*\{([^}]*)\}/m.exec(css)?.[1] ?? '';
    expect(rule).toMatch(/\bcolor:\s*var\(--fz-gold\)/);
    const fill = /\bbackground:\s*color-mix\(in srgb, var\(--fz-gold\) (\d+)%, transparent\)/.exec(rule);
    expect(fill, "the current tab's fill").not.toBeNull();
    const mixed = mix(token('fz-gold'), token('fz-panel'), Number(fill![1]) / 100);
    expect(contrast(token('fz-gold'), mixed)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps frames visible', () => {
    for (const surface of ['fz-base', 'fz-panel']) {
      expect(contrast(token('fz-frame'), token(surface)), `fz-frame on ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps every color a token', () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(ROOT, '');
    // A declaration's value runs from its ":" to its ";" (or the "}" closing its block). A selector never matches: it
    // ends at "{", so "#guild-invite" or "a:hover" don't count.
    const values = [...rules.matchAll(/:([^:;{}]*)[;}]/g)].map(([, value]) => value!.trim());
    expect(values.length).toBeGreaterThan(0);
    const literals = values.filter((value) => /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i.test(value));
    expect(literals).toEqual([]);
  });

  it("declares exactly the sheet's tokens", () => {
    expect(rootTokens()).toEqual({
      '--fz-base': '#1b1e33',
      '--fz-panel': '#23263f',
      '--fz-frame': '#b8954a',
      '--fz-gold': '#d9b45a',
      '--fz-text': '#e9e2cf',
      '--fz-muted': '#9c98b0',
      '--fz-tooltip': '#0e101e',
      '--fz-green': '#3fd06b',
      '--fz-error': '#ffa39a',
      '--rarity-legendary': '#ff8a3d',
      '--rarity-epic': '#a970ff',
      '--rarity-rare': '#4c9bff',
      '--rarity-uncommon': '#3fd06b',
    });
  });
});

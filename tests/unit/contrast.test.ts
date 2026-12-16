import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../../src/styles/site.css', import.meta.url), 'utf8');

function token(name: string): string {
  const value = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(css)?.[1];
  if (!value) throw new Error(`--color-${name} is not a six-digit hex color in site.css`);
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

describe('the main site colors', () => {
  it('draw borders of inputs and secondary buttons at 3:1 or more (WCAG 1.4.11)', () => {
    // The line token borders a field (filled with surface) sitting on the page (base).
    expect(contrast(token('line'), token('base'))).toBeGreaterThanOrEqual(3);
    expect(contrast(token('line'), token('surface'))).toBeGreaterThanOrEqual(3);
  });
});

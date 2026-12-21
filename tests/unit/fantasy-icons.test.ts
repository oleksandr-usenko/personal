import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ICON_AUTHORS, ICON_SOURCE, ICONS } from '../../src/data/fantasy-icons';
import { iconCreditLine, iconCredits, iconId, iconPage, iconSymbol } from '../../src/lib/fantasy/icons';

// The sheet's icons are game-icons.net's, CC BY 3.0, vendored byte for byte (site spec §7.5): the credits name each author,
// and the sprite recolors them at build, so a file in any other shape must fail here before it reaches a page.
const DIR = new URL('../../src/assets/fantasy/icons/', import.meta.url);
const file = (path: string) => new URL(path, DIR);
const text = (path: string) => readFileSync(file(path), 'utf8');

const SOURCE_START =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M0 0h512v512H0z"/><path fill="#fff" d="';

describe('the vendored icons', () => {
  it('has a vendored file for every icon, and no file without one', () => {
    const vendored = readdirSync(DIR, { recursive: true, encoding: 'utf8' })
      .map((path) => path.replaceAll('\\', '/'))
      .filter((path) => path.endsWith('.svg'))
      .map((path) => path.slice(0, -'.svg'.length));
    expect(vendored.sort()).toEqual([...ICONS].sort());
  });

  it('keeps each file as the source ships it', () => {
    for (const ref of ICONS) {
      const path = `${ref}.svg`;
      const svg = text(path);
      expect(statSync(file(path)).size, ref).toBeLessThanOrEqual(6_000);
      expect(svg.startsWith(SOURCE_START), ref).toBe(true);
      expect(svg.match(/<path/g), ref).toHaveLength(2);
      for (const banned of ['<script', '<image', 'href', 'style=']) expect(svg, ref).not.toContain(banned);
      expect(svg, ref).not.toMatch(/\son\w+\s*=/i);
    }
  });

  it("knows every icon's author", () => {
    for (const ref of ICONS) expect(Object.keys(ICON_AUTHORS), ref).toContain(ref.split('/')[0]);
  });

  it('says where the files came from', () => {
    const readme = text('README.md');
    expect(readme).toContain(ICON_SOURCE.commit);
    expect(readme).toContain('CC BY 3.0');
    for (const author of Object.values(ICON_AUTHORS)) expect(readme).toContain(author.name);
  });
});

describe('iconCredits', () => {
  it('credits each author once, with all their icons', () => {
    const credits = iconCredits(ICONS);
    expect(credits.map((credit) => credit.name)).toEqual(['Lorc', 'Delapouite', 'Lucas', 'Skoll', 'Caro Asercion']);
    expect(credits.flatMap((credit) => credit.icons.map((icon) => icon.ref)).sort()).toEqual([...ICONS].sort());
    expect(iconCredits(['lorc/cat'])).toHaveLength(1);
  });
});

describe('iconCreditLine', () => {
  it('credits the authors of these icons in one line of plain text, for an image that carries no links', () => {
    expect(iconCreditLine(['delapouite/ring', 'caro-asercion/bunny-slippers', 'lorc/cat', 'delapouite/mouse'])).toBe(
      'Icons made by Lorc, Delapouite and Caro Asercion, from game-icons.net, CC BY 3.0, recolored',
    );
    expect(iconCreditLine(['lorc/cat'])).toBe('Icons made by Lorc, from game-icons.net, CC BY 3.0, recolored');
  });
});

describe('iconSymbol', () => {
  it('builds a symbol the page can color', () => {
    const keyboard = iconSymbol(text('delapouite/keyboard.svg'), 'gi-delapouite-keyboard');
    expect(keyboard.startsWith('<symbol id="gi-delapouite-keyboard" viewBox="0 0 512 512"><path d="')).toBe(true);
    expect(keyboard).not.toContain('M0 0h512v512H0z');
    expect(keyboard).not.toContain('fill=');

    const mouse = text('delapouite/mouse.svg');
    expect(mouse.endsWith('\n')).toBe(true);
    expect(iconSymbol(mouse, 'gi-delapouite-mouse').endsWith('</symbol>')).toBe(true);

    expect(() => iconSymbol('<svg><script/></svg>', 'x')).toThrow();
  });
});

describe('iconPage and iconId', () => {
  it('links an icon to its page', () => {
    expect(iconPage('lorc/cat')).toBe('https://game-icons.net/1x1/lorc/cat.html');
    expect(iconId('caro-asercion/bunny-slippers')).toBe('gi-caro-asercion-bunny-slippers');
  });
});

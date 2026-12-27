import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import astroConfig from '../../astro.config';
import { FONT_LIMIT_BYTES } from '../../scripts/first-paint';
import { sheetRows } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import { cvUk } from '../../src/data/cv.uk';
import { wordsEn } from '../../src/data/words.en';
import { wordsUk } from '../../src/data/words.uk';
import { LOCALE_INFO } from '../../src/lib/locales';
import { stringsIn } from '../helpers/strings-in';
import { hasHintProgram, lineMetrics, missingFrom, namesIn, weightOf } from '../helpers/woff2';

// The fonts of the Ukrainian pages. Each file is cut to the characters those pages can need, and a character it lacks is
// drawn in another font, with no error anywhere. astro.config.ts says how each file is made.

const FONTS = 'src/assets/fonts';
const DISPLAY = `${FONTS}/cormorant-garamond-uk-600.woff2`;
const BODY = ([400, 500, 600] as const).map((weight) => ({ weight, file: `${FONTS}/fixel-text-uk-${weight}.woff2` }));
const SWITCH = `${FONTS}/karla-switch-600.woff2`;
const ENGLISH_DISPLAY = `${FONTS}/cormorant-garamond-latin-600.woff2`;
const PAGE_FONTS = [DISPLAY, ...BODY.map(({ file }) => file)];

const inRepo = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const read = (path: string) => readFileSync(inRepo(path), 'utf8');
const missing = (font: string, text: string) => missingFrom(inRepo(font), text);
const family = (cssVariable: string) => astroConfig.fonts?.find((font) => font.cssVariable === cssVariable);

/**
 * All that the Ukrainian pages can show: every line of the text with its functions answered, all twelve months, which the
 * data's dates don't reach, the facts, which stay in Latin letters, and the language codes.
 */
const SHOWN = [
  ...stringsIn(cv).map(({ value }) => value),
  ...sheetRows(cv, cvUk, wordsEn, wordsUk, { ownCv: false }).map(({ translated }) => translated),
  ...Array.from({ length: 12 }, (_, at) => wordsUk.format.period(`2025-${String(at + 1).padStart(2, '0')}`, 'present')),
  ...Object.values(LOCALE_INFO).map(({ code }) => code),
].join('');

const UKRAINIAN = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ';
/**
 * What a next version of the text may need, and what a visitor may type into the form: the four letters that Russian has
 * and Ukrainian hasn't are there so that a name or a message with them is drawn in the page's font.
 */
const TYPED = `${UKRAINIAN}${UKRAINIAN.toLowerCase()}ЁЪЫЭёъыэ’ʼ«»№\u00a0—`;

describe('what reads a font for these tests', () => {
  it('finds the characters a font has, and those it lacks', () => {
    expect(missing(ENGLISH_DISPLAY, 'Oleksandr – "é" €\u00a0')).toEqual([]);
    expect(missing(ENGLISH_DISPLAY, 'aґЖ№aґ')).toEqual(['ґ', 'Ж', '№']);
  });
});

describe("the Ukrainian pages' fonts", () => {
  it.each(PAGE_FONTS)('%s has every character of the pages, and those a visitor may type', (font) => {
    expect(missing(font, SHOWN)).toEqual([]);
    expect(missing(font, TYPED)).toEqual([]);
  });

  it.each(PAGE_FONTS)("%s stays under the line a home page's LCP needs", (font) => {
    expect(statSync(inRepo(font)).size).toBeLessThanOrEqual(FONT_LIMIT_BYTES);
  });

  // Fixel's own line has a gap and sets the capitals higher. These figures put them where Karla's stand on the other pages.
  it.each(BODY)('the body font stands in its line as Karla does, at weight $weight', ({ file }) => {
    const line = { ascent: 913, descent: -177, lineGap: 0 };
    const win = { ascent: 913, descent: -177 };
    expect(lineMetrics(inRepo(file))).toEqual({ unitsPerEm: 1000, hhea: line, typo: line, win });
  });

  it("the display font has the same line as the other pages' one", () => {
    const line = { ascent: 924, descent: -287, lineGap: 0 };
    expect(lineMetrics(inRepo(DISPLAY))).toMatchObject({ unitsPerEm: 1000, hhea: line, typo: line });
    expect(lineMetrics(inRepo(DISPLAY))).toEqual(lineMetrics(inRepo(ENGLISH_DISPLAY)));
  });
});

describe("the mode switch's font", () => {
  it('has every letter of its two words', () => {
    const words = [...read('src/components/ModeSwitch.astro').matchAll(/\blabel: '([^']+)'/g)].map(([, word]) => word);
    expect(words).toHaveLength(2);
    expect(missing(SWITCH, words.join(' ')), 'Cut the file again for the new words: astro.config.ts says how').toEqual([]);
  });

  // The whole Karla 600, 13 432 bytes, took the page over its LCP budget.
  it('is small enough to cost the first paint nothing', () => {
    expect(statSync(inRepo(SWITCH)).size).toBeLessThanOrEqual(2_000);
  });

  // Without it, a Linux that hints fonts in full, as GitHub's does, makes "Formal" a pixel wider than in the whole Karla,
  // and the switch moves between the modes. On Windows the browser tests can't tell.
  it('keeps the program that has Linux space its letters as in the whole font', () => {
    expect(hasHintProgram(inRepo(SWITCH)), 'Cut the file with its hints: astro.config.ts says how').toBe(true);
  });

  it('is asked for by the switch, which stays in the body font on a page without it', () => {
    expect(read('src/styles/bar.css')).toContain('var(--font-switch, var(--font-body))');
  });
});

describe('the families in astro.config.ts', () => {
  it('are the files in the repository', () => {
    const local = (files: { weight: number; file: string }[]) => ({
      provider: { name: 'local' },
      options: { variants: files.map(({ weight, file }) => ({ src: [`./${file}`], weight, style: 'normal' })) },
    });
    expect(family('--font-display-uk')).toMatchObject(local([{ weight: 600, file: DISPLAY }]));
    expect(family('--font-body-uk')).toMatchObject(local(BODY));
    expect(family('--font-switch')).toMatchObject(local([{ weight: 600, file: SWITCH }]));
  });

  it('give each file the weight it was drawn in', () => {
    const files = astroConfig.fonts!.flatMap(({ provider, options }) =>
      provider.name === 'local' ? (options as { variants: { src: string[]; weight: number }[] }).variants : [],
    );
    expect(files.length).toBeGreaterThanOrEqual(6);
    for (const { src, weight } of files) expect(weightOf(inRepo(src[0]!)), src[0]).toBe(weight);
  });

  // Astro keeps some things for the first family that has them, so one of these before the other pages' would change them.
  it("come after the other pages' display and body fonts", () => {
    const order = astroConfig.fonts!.map(({ cssVariable }) => cssVariable);
    expect(order).toEqual(expect.arrayContaining(['--font-display', '--font-body']));
    for (const own of ['--font-display-uk', '--font-body-uk', '--font-switch']) {
      for (const shared of ['--font-display', '--font-body']) {
        expect(order.indexOf(own), `${own} after ${shared}`).toBeGreaterThan(order.indexOf(shared));
      }
    }
  });
});

describe("the fonts' licenses", () => {
  // The site serves a font file by itself, and the license asks that each copy carry the notice and the license.
  it.each(readdirSync(inRepo(FONTS)).filter((name) => name.endsWith('.woff2')))('%s names its own', (font) => {
    const names = namesIn(inRepo(`${FONTS}/${font}`));
    expect(names.get(0)).toMatch(/^Copyright /);
    expect(names.get(14)).toMatch(/^https:\/\/(openfontlicense\.org|scripts\.sil\.org\/OFL)$/);
  });

  it.each(BODY)("Fixel's notice is its license file's, at weight $weight", ({ file }) => {
    const names = namesIn(inRepo(file));
    expect(names.get(0)).toBe(read(`${FONTS}/fixel-text-OFL.txt`).split('\n')[0]);
    expect(names.get(13)).toContain('licensed under the SIL Open Font License, Version 1.1');
  });

  it.each([
    ['OFL.txt', 'Cormorant Project Authors'],
    ['fixel-text-OFL.txt', 'Copyright (c) 2023 MacPaw'],
    ['karla-OFL.txt', 'Copyright 2019 The Karla Project Authors'],
  ])('%s is there, with its copyright notice', (license, copyright) => {
    expect(read(`${FONTS}/${license}`)).toContain(copyright);
    expect(read(`${FONTS}/${license}`)).toContain('SIL OPEN FONT LICENSE Version 1.1');
  });
});

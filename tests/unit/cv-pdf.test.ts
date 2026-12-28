import { existsSync, readFileSync } from 'node:fs';
import { extractText, getDocumentProxy } from 'unpdf';
import { beforeAll, describe, expect, it } from 'vitest';
import { CV_PDFS } from '../../scripts/cv-pdfs';
import { cvFor } from '../../src/data/cv-text';
import { cvWordsFor } from '../../src/data/words';
import { LOCALE_INFO } from '../../src/lib/locales';
import { canonicalUrl, SITE_URL } from '../../src/lib/site';
import { PHONE_PATTERN } from '../helpers/phone';

type Pdf = Awaited<ReturnType<typeof getDocumentProxy>>;

// The committed PDFs, as a recruiter downloads them. `pnpm check:assets` separately proves that each matches its page.
describe.each(CV_PDFS)('the CV PDF $file', ({ locale, file }) => {
  const path = new URL(`../../public/${file}`, import.meta.url);
  const { cv: words, links } = cvWordsFor(locale);
  let pdf: Pdf;
  let text: string;
  let pageTexts: string[];
  let addresses: (string | undefined)[];

  beforeAll(async () => {
    expect(existsSync(path), `public/${file} isn't there: run pnpm build && pnpm assets`).toBe(true);
    pdf = await getDocumentProxy(new Uint8Array(readFileSync(path)));
    text = (await extractText(pdf, { mergePages: true })).text.replace(/\s+/g, ' ');
    pageTexts = (await extractText(pdf, { mergePages: false })).text;
    const pages = await Promise.all(Array.from({ length: pdf.numPages }, (_, at) => pdf.getPage(at + 1)));
    const annotations = (await Promise.all(pages.map((page) => page.getAnnotations()))).flat();
    // An address the reader finds wrong is only in `unsafeUrl`.
    addresses = annotations.filter(({ subtype }) => subtype === 'Link').map(({ url, unsafeUrl }) => url ?? unsafeUrl);
  });

  it('has one or two pages', () => {
    expect([1, 2]).toContain(pdf.numPages);
  });

  it('is A4', async () => {
    const { width, height } = (await pdf.getPage(1)).getViewport({ scale: 1 });
    expect(Math.abs(width - 595.28)).toBeLessThanOrEqual(1);
    expect(Math.abs(height - 841.89)).toBeLessThanOrEqual(1);
  });

  it('reads in order: name, summary, experience newest first, portfolio, skills, education, languages', () => {
    // Each search starts after the previous match: in English the first skill group is also called "Languages".
    const order = [
      'Oleksandr Usenko',
      words.sections.summary,
      words.sections.experience,
      'Apunterra',
      'CTAIMA',
      'Datacave',
      'Cleveroad',
      'Computools',
      words.sections.portfolio,
      'Lessonberg',
      words.sections.skills,
      words.sections.education,
      words.sections.languages,
    ];
    let from = 0;
    const missing: string[] = [];
    for (const word of order) {
      const at = text.indexOf(word, from);
      if (at < 0) missing.push(word);
      else from = at + word.length;
    }
    expect(missing, `not found in order after the previous match`).toEqual([]);
  });

  it('ends no page with a heading whose section starts on the next one', () => {
    const lastLines = pageTexts.slice(0, -1).map((page) => page.trim().split('\n').at(-1));
    for (const heading of Object.values(words.sections)) expect(lastLines).not.toContain(heading);
  });

  it('breaks a role between two bullets only, with two or more on each page', () => {
    // Lines wrap where they like, so the words are compared without their spaces.
    const dense = (value: string) => value.replace(/\s+/g, '');
    const { experience, projects } = cvFor(locale);
    const lists = [...experience.map(({ bullets }) => bullets), ...projects.map(({ cvBullets }) => cvBullets)];
    const starts = [
      ...Object.values(words.sections),
      ...experience.map(({ company }) => company),
      ...projects.map(({ name }) => name),
      ...lists.flatMap((bullets) => bullets.slice(2, -1)),
    ].map(dense);
    for (const page of pageTexts.slice(1).map(dense)) {
      expect(starts.some((start) => page.startsWith(start)), `a page starts with "${page.slice(0, 60)}"`).toBe(true);
    }
  });

  it('carries the email address and the website', () => {
    expect(text).toContain('olexandr.usenko@gmail.com');
    expect(text).toContain('oleksandr-usenko.com');
  });

  // `pnpm check:assets` compares only the text, so it wouldn't see a link that leads elsewhere.
  it("links the website to its language's home page", () => {
    expect(addresses.filter((url) => url?.startsWith(SITE_URL))).toEqual([canonicalUrl(LOCALE_INFO[locale].home)]);
  });

  // A link by path would lead to the address the script renders at, which exists nowhere else.
  it('links only to https and mailto addresses', () => {
    expect(addresses.filter((url) => !/^(?:https|mailto):/.test(url ?? ''))).toEqual([]);
  });

  it('sets all its text in Hanken Grotesk, not a fallback font', () => {
    // A font that failed to load would leave the PDF in Arial, and possibly still on two pages. So would one character
    // outside the font's latin subset (an arrow, say): the browser draws it in the fallback, here or on CI's runner.
    const fonts = [...readFileSync(path).toString('latin1').matchAll(/\/BaseFont\s*\/[A-Z]{6}\+([\w-]+)/g)].map(
      (match) => match[1],
    );
    expect(fonts).toEqual(expect.arrayContaining(['HankenGrotesk-Regular', 'HankenGrotesk-Bold']));
    expect(fonts.filter((font) => !font.startsWith('HankenGrotesk-'))).toEqual([]);
  });

  it("carries no screen-reader note, which a printed page doesn't need", () => {
    expect(text).not.toContain(links.newTab);
  });

  it('has no phone number', () => {
    expect(text).not.toMatch(PHONE_PATTERN);
  });
});

import { readFileSync } from 'node:fs';
import { extractText, getDocumentProxy } from 'unpdf';
import { beforeAll, describe, expect, it } from 'vitest';
import { PHONE_PATTERN } from '../helpers/phone';

// The committed PDF, as a recruiter downloads it. `pnpm check:assets` separately proves it matches the current /cv.
const PDF_PATH = new URL('../../public/oleksandr-usenko-cv.pdf', import.meta.url);

type Pdf = Awaited<ReturnType<typeof getDocumentProxy>>;
let pdf: Pdf;
let text: string;

beforeAll(async () => {
  pdf = await getDocumentProxy(new Uint8Array(readFileSync(PDF_PATH)));
  text = (await extractText(pdf, { mergePages: true })).text.replace(/\s+/g, ' ');
});

describe('the CV PDF', () => {
  it('has one or two pages', () => {
    expect([1, 2]).toContain(pdf.numPages);
  });

  it('is A4', async () => {
    const { width, height } = (await pdf.getPage(1)).getViewport({ scale: 1 });
    expect(Math.abs(width - 595.28)).toBeLessThanOrEqual(1);
    expect(Math.abs(height - 841.89)).toBeLessThanOrEqual(1);
  });

  it('reads in order: name, summary, experience newest first, portfolio, skills, education, languages', () => {
    // Each search starts after the previous match: the first skill group is also called "Languages".
    const order = [
      'Oleksandr Usenko',
      'Summary',
      'CTAIMA',
      'Datacave',
      'Cleveroad',
      'Computools',
      'Portfolio',
      'Apunterra',
      'Skills',
      'Education',
      'Languages',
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

  it('carries the email address and the website', () => {
    expect(text).toContain('olexandr.usenko@gmail.com');
    expect(text).toContain('oleksandr-usenko.com');
  });

  it('sets all its text in Hanken Grotesk, not a fallback font', () => {
    // A font that failed to load would leave the PDF in Arial, and possibly still on two pages. So would one character
    // outside the font's latin subset (an arrow, say): the browser draws it in the fallback, here or on CI's runner.
    const fonts = [...readFileSync(PDF_PATH).toString('latin1').matchAll(/\/BaseFont\s*\/[A-Z]{6}\+([\w-]+)/g)].map(
      (match) => match[1],
    );
    expect(fonts).toEqual(expect.arrayContaining(['HankenGrotesk-Regular', 'HankenGrotesk-Bold']));
    expect(fonts.filter((font) => !font.startsWith('HankenGrotesk-'))).toEqual([]);
  });

  it("carries no screen-reader note, which a printed page doesn't need", () => {
    expect(text).not.toContain('opens in a new tab');
  });

  it('has no phone number', () => {
    expect(text).not.toMatch(PHONE_PATTERN);
  });
});

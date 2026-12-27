import type { TextRules } from './text-rules';

/** What groups thousands: a comma, or, where that is the decimal sign, a point or a space (plain, no-break, narrow). */
const GROUPING = { '.': /(?<=\d),(?=\d{3}(?!\d))/g, ',': /(?<=\d)[. \u00a0\u202f](?=\d{3}(?!\d))/g };
const NUMBER = { '.': /\d+(?:\.\d+)?/g, ',': /\d+(?:,\d+)?/g };

/**
 * The numbers a text states in digits, sorted and written with a point, so that a sentence and its translation can be
 * compared: "2.6s" and "2,6 s" both give 2.6, "5,000" and "5.000" both 5000. `decimal` is the text's decimal sign.
 * Numbers written as words aren't found: the reader's sheet covers those (`scripts/translation-sheet.ts`).
 */
export function numbersOf(text: string, decimal: '.' | ','): string[] {
  const ungrouped = text.replace(GROUPING[decimal], '');
  return (ungrouped.match(NUMBER[decimal]) ?? []).map((number) => number.replace(',', '.')).sort();
}

/**
 * A number and its unit, not as the language writes the two: with an ordinary space, or none, where a no-break space
 * should keep them on one line, or with any space where the unit stands right after the number.
 */
export function looseUnit({ spacedUnits, tightUnits }: Pick<TextRules, 'spacedUnits' | 'tightUnits'>): RegExp {
  const wrong = [
    ...spacedUnits.map((unit) => ` ?${unit}`),
    ...tightUnits.map((unit) => `[ \\u00A0\\u202F]${unit}`),
  ];
  return new RegExp(`\\d(?:${wrong.join('|')})(?![\\p{L}\\p{N}])`, 'u');
}

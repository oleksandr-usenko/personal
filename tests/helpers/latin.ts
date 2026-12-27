// The latin subset's unicode-range, as every family the site loads declares it: the Fonts API writes it for the others,
// and the display font's is written by hand in astro.config.ts (`display-font.test.ts`). A character outside it (an
// arrow, say) is drawn in the fallback font: Arial on Windows, whatever the CI runner has on Linux.
export const LATIN: [number, number][] = [
  [0x0000, 0x00ff], [0x0131, 0x0131], [0x0152, 0x0153], [0x02bb, 0x02bc], [0x02c6, 0x02c6], [0x02da, 0x02da],
  [0x02dc, 0x02dc], [0x0304, 0x0304], [0x0308, 0x0308], [0x0329, 0x0329], [0x2000, 0x206f], [0x20ac, 0x20ac],
  [0x2122, 0x2122], [0x2191, 0x2191], [0x2193, 0x2193], [0x2212, 0x2212], [0x2215, 0x2215], [0xfeff, 0xfeff],
  [0xfffd, 0xfffd],
];

/** The characters of `text` the fonts' latin subset can't draw, each once. */
export function outsideLatin(text: string): string[] {
  return [...new Set(text)].filter(
    (ch) => !LATIN.some(([from, to]) => ch.codePointAt(0)! >= from && ch.codePointAt(0)! <= to),
  );
}

const LATIN_WORD = String.raw`\p{Script=Latin}[\p{Script=Latin}\p{N}]*`;

/** The words in Latin letters in a text, those that stand together as one: "B2B", "React Native", "Spec-Driven Development". */
export function latinRuns(text: string): string[] {
  return text.match(new RegExp(`${LATIN_WORD}(?:[ -]${LATIN_WORD})*`, 'gu')) ?? [];
}

/** The Cyrillic capitals drawn like Latin ones. */
const LOOK_ALIKES = 'АВЕЅІЈКМНОРСТУХ';

/**
 * What looks like a Latin name but is typed in Cyrillic letters: a letter that touches a digit ("В2В"), or an
 * abbreviation all of whose letters have a Latin twin ("СЕТ").
 */
export function cyrillicLookAlikes(text: string): string[] {
  const words = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.filter(
    (word) => /\p{Script=Cyrillic}\p{N}|\p{N}\p{Script=Cyrillic}/u.test(word) || new RegExp(`^[${LOOK_ALIKES}]{2,}$`, 'u').test(word),
  );
}

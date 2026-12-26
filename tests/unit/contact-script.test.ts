import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { importsOf } from '../../scripts/js-budget';
import { wordLeaves } from '../../scripts/translation-rows';
import { cvFor } from '../../src/data/cv-text';
import { wordsFor } from '../../src/data/words';

// The browser gets one script for every language and both forms, so a word in it would be English on a Spanish page
// (translations spec §6). The page hands it each line instead, as a data attribute of the form's status element.

const source = readFileSync(new URL('../../src/scripts/contact-form.ts', import.meta.url), 'utf8');

/** The form's own words, too short ones left out: the script may hold those letters for another reason. */
const words = wordLeaves(wordsFor('en'), cvFor('en'))
  .filter(({ path, value }) => path.startsWith('contact.') && value.length > 3)
  .map(({ value }) => value);

/**
 * Whether the script says this. Whole words only: `FieldName` and `dataset.sentMessage` hold the labels "Name" and
 * "Message" as parts of longer names, which no visitor reads.
 */
const says = (text: string) =>
  new RegExp(String.raw`(?<!\w)${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\w)`).test(source);

describe("the form's script carries no language", () => {
  it('imports nothing, where words could come from', () => {
    expect(importsOf(source)).toEqual([]);
    // One whose path isn't written out, too.
    expect(source).not.toMatch(/\bimport\s*\(/);
  });

  it("holds none of the form's words", () => {
    expect(words).toContain('Sending…');
    expect(words).toContain('Name');
    expect(words.filter(says)).toEqual([]);
  });
});

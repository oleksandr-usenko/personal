import { englishWordLeaves, type WordFacts } from '../../scripts/translation-rows';
import type { BorrowedCvWords, SiteWords } from '../../src/data/words';

/** Stands in for the data wherever a page word takes a fact, so that a new project or another city changes no word. */
const ANY_FACTS: WordFacts = {
  identity: { name: 'NAME', location: { city: 'CITY', timezone: 'TIME ZONE' } },
  experience: [{ id: 'a job', start: '2001-01', end: '2002-02' }],
  projects: [{ id: 'a project', name: 'PROJECT' }],
};

/** The English that a language's page words were made from, by their paths, as its snapshot holds it. */
export function englishOfWords(words: SiteWords & Partial<BorrowedCvWords>): string {
  /** Whether the language has the word at a path, "hero.write" or "format.period(a job)". */
  const has = (path: string) =>
    path
      .replace(/\(.*$/, '')
      .split('.')
      .reduce<unknown>((part, key) => (part as Record<string, unknown> | undefined)?.[key], words) !== undefined;
  const own = englishWordLeaves(ANY_FACTS).filter(({ path }) => has(path));
  return `${JSON.stringify(Object.fromEntries(own.map(({ path, value }) => [path, value])), null, 2)}\n`;
}

import type { SiteWords } from '../../src/data/words';

/** What a language's words hold at a path such as "meta.cv", if anything. */
export function wordAt(words: SiteWords, path: string): unknown {
  return path.split('.').reduce<unknown>((part, key) => (part as Record<string, unknown> | undefined)?.[key], words);
}

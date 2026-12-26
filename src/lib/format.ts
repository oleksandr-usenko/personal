import type { Cv, Tier } from '../data/schema';
import { wordsFor } from '../data/words';
import type { Locale } from './locales';

/**
 * The CV data in words, in a page's language. Each sentence is written in that language's `words.<lang>.ts`; these
 * functions only hand it the facts.
 */

/** All they read of the data, so they take a formal page's CV (`cvFor`) and the whole of `cv.ts` alike. */
type Identified = Pick<Cv, 'identity'>;

/** "2025-10", "2026-10" → "Oct 2025 – Oct 2026"; an open end reads "present". */
export function formatPeriod(start: string, end: string | 'present', locale: Locale): string {
  return wordsFor(locale).format.period(start, end);
}

/** "Available now" */
export function statusText(cv: Identified, locale: Locale): string {
  return wordsFor(locale).format.status[cv.identity.availability.status];
}

/** "Full-time roles and B2B contracts" */
export function openToText(cv: Identified, locale: Locale): string {
  return wordsFor(locale).format.openTo(cv.identity.availability.openTo);
}

/** "Available now for full-time roles and B2B contracts" */
export function availabilityShort(cv: Identified, locale: Locale): string {
  const { status, openTo } = cv.identity.availability;
  return wordsFor(locale).format.availabilityShort(status, openTo);
}

/** "Available now for full-time roles and B2B contracts, from Valencia (CET)" */
export function availabilityLine(cv: Identified, locale: Locale): string {
  const { availability, location } = cv.identity;
  return wordsFor(locale).format.availabilityLine(
    availability.status,
    availability.openTo,
    location.city,
    location.timezone,
  );
}

/** "core skill" */
export function tierLabel(tier: Tier, locale: Locale): string {
  return wordsFor(locale).format.tier[tier];
}

import { wordsFor } from '../../data/words';
import type { Locale } from '../locales';

/**
 * The line for a failure the endpoint reported, in a page's language. The result pages read the reason from their
 * address, so it may be anything: one that isn't the endpoint's gets the generic line.
 */
export function contactErrorMessage(reason: string | null | undefined, locale: Locale): string {
  const { errors } = wordsFor(locale).contact;
  switch (reason) {
    case 'rate_limited':
    case 'send_failed':
    case 'invalid':
      return errors[reason];
    default:
      return errors.generic;
  }
}

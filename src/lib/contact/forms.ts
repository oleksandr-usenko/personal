import { wordsFor } from '../../data/words';
import { DEFAULT_LOCALE, isLocale, LOCALE_INFO, type Locale } from '../locales';

/**
 * The forms that post to the contact function, and what each says and where it leads in a language (site spec §8,
 * translations spec §6). A form names itself, and its language, in the address it posts to; the function sends a plain
 * post's answer only to one of these pages. Only server code imports this file (the handler, the result pages, the
 * forms' frontmatter), never the browser's script, which gets its words from the page (`statusWords`).
 */
const CONTACT_FORMS = {
  /** The main site's form: its pages and titles are its language's own. */
  site: null,
  /** The sheet's, in English only, as the sheet is. */
  fantasy: {
    sent: '/fantasy/sent',
    error: '/fantasy/error',
    sentTitle: 'Invite sent.',
    notSentTitle: 'Invite not sent.',
  },
} as const;

export type ContactFormId = keyof typeof CONTACT_FORMS;

/** The form a request names: a name on the list, or else the site's form. An inherited name ("toString") is none. */
export function contactFormId(value: string | null | undefined): ContactFormId {
  return typeof value === 'string' && Object.hasOwn(CONTACT_FORMS, value) ? (value as ContactFormId) : 'site';
}

/** The language a request names: one on the list, or else English. The fantasy form is in English whatever it names. */
export function contactLocale(form: ContactFormId, value: string | null | undefined): Locale {
  return form === 'site' && isLocale(value) ? value : DEFAULT_LOCALE;
}

/** The pages a plain post of this form is answered on. */
export function resultPages(form: ContactFormId, locale: Locale): { sent: string; error: string } {
  const own = CONTACT_FORMS[form];
  if (own) return { sent: own.sent, error: own.error };
  const { contactSent, contactError } = LOCALE_INFO[locale];
  return { sent: contactSent, error: contactError };
}

/** The address a form posts to. The site's English form names nothing: it is what the function takes any other for. */
export function contactAction(form: ContactFormId, locale: Locale): string {
  if (form !== 'site') return `/api/contact?form=${form}`;
  return locale === DEFAULT_LOCALE ? '/api/contact' : `/api/contact?lang=${locale}`;
}

/** The words of a form's language: the fantasy form's are English even when it is asked for in another. */
const contactWords = (form: ContactFormId, locale: Locale) => wordsFor(contactLocale(form, locale)).contact;

export function sentTitle(form: ContactFormId, locale: Locale): string {
  return CONTACT_FORMS[form]?.sentTitle ?? contactWords(form, locale).sentTitle;
}

export function notSentTitle(form: ContactFormId, locale: Locale): string {
  return CONTACT_FORMS[form]?.notSentTitle ?? contactWords(form, locale).notSentTitle;
}

/** What a form says once its message is sent: its title, then when to expect a reply. */
export function sentMessage(form: ContactFormId, locale: Locale): string {
  return `${sentTitle(form, locale)} ${contactWords(form, locale).sentDetail}`;
}

/** Every word the browser's script shows, as the status element's data attributes. */
export function statusWords(
  form: ContactFormId,
  locale: Locale,
): Record<
  'data-sent-message' | 'data-sending' | 'data-error-generic' | 'data-error-rate-limited' | 'data-error-send-failed',
  string
> {
  const { sending, errors } = contactWords(form, locale);
  return {
    'data-sent-message': sentMessage(form, locale),
    'data-sending': sending,
    'data-error-generic': errors.generic,
    'data-error-rate-limited': errors.rate_limited,
    'data-error-send-failed': errors.send_failed,
  };
}

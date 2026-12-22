import { SENT_DETAIL } from './messages';

/**
 * The forms that post to the contact function, each with its own result pages and titles (site spec §8). A form names
 * itself with `form` in the address it posts to; the function sends a plain post's answer only to one of these pages.
 * Only server code imports this file (the handler, the result pages, the forms' frontmatter), never the browser's
 * script, so `/` never carries the list.
 */
export const CONTACT_FORMS = {
  site: {
    sent: '/contact/sent',
    error: '/contact/error',
    sentTitle: 'Message sent.',
    notSentTitle: 'Message not sent.',
  },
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

/** What a form says once its message is sent: its title, then when to expect a reply. */
export function sentMessage(form: ContactFormId): string {
  return `${CONTACT_FORMS[form].sentTitle} ${SENT_DETAIL}`;
}

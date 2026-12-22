/**
 * What the visitor reads after sending a contact form: inline when JavaScript runs (`contact-form.ts`), on the result
 * pages when it doesn't. The error lines and the reply time are fixed copy (site spec §8); each form's titles, and so
 * its success line, are in `forms.ts`, which the browser's script never imports.
 */

export const SENT_DETAIL = "I'll reply within a day or two.";

export const GENERIC_ERROR = "Something went wrong and your message wasn't sent. Please email me directly.";

const ERRORS = {
  rate_limited: 'Too many messages from your connection in a short time. Wait ten minutes, or email me directly.',
  send_failed: "The mail service didn't accept your message. Please email me directly.",
  // Only a visitor without JavaScript sees this one: with it, each field shows its own message.
  invalid:
    "Some of what you entered wasn't accepted, so your message wasn't sent. Go back to check your name, email and message, or email me directly.",
} as const;

/** The message for a failure the endpoint reported; a reason it doesn't know gets the generic one. */
export function contactErrorMessage(reason: string | null | undefined): string {
  switch (reason) {
    case 'rate_limited':
    case 'send_failed':
    case 'invalid':
      return ERRORS[reason];
    default:
      return GENERIC_ERROR;
  }
}

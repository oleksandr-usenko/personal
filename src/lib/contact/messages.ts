/**
 * What the visitor reads after sending the contact form: inline when JavaScript runs (`contact-form.ts`), on the result
 * pages when it doesn't. The success line and the error lines are fixed copy (site spec §8).
 */

export const SENT_TITLE = 'Message sent.';
export const SENT_DETAIL = "I'll reply within a day or two.";
export const SENT_MESSAGE = `${SENT_TITLE} ${SENT_DETAIL}`;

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

/** Matches anything shaped like a phone number: 9 or more digits, optionally separated by single spaces or dashes. */
export const PHONE_PATTERN = /(?:\+\d{1,3}[\s-]?)?(?:\d[\s-]?){9,}/;

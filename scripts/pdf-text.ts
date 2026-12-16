/**
 * PDF text in a form two renders of the same page can be compared in: all whitespace removed. Where lines wrap can
 * differ between operating systems, and a word broken at its hyphen comes out as "on- call" in one PDF and "on-call"
 * in another; what the CV says is the same.
 */
export function comparableText(text: string): string {
  return text.replace(/\s+/g, '');
}

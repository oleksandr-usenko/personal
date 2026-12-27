/**
 * The way back from the character sheet to the home page a visitor came from, in their language (translations spec §4).
 * A home page notes its address in the tab's storage; the sheet, whose links are the English ones, reads it there.
 * Another script or an extension can write there too, so only an address on the fixed list of home pages ever becomes a
 * link. Without a note, without JavaScript or where the storage is blocked, the English links stay.
 *
 * `wayBack` ships as its own source text (`wayBackScript`), so it is self-contained: it uses nothing from outside its
 * body but what a browser has.
 */
import { DEFAULT_LOCALE, LOCALE_INFO, LOCALES, type LocaleInfo } from './locales';

/** The note's name in `sessionStorage`. */
export const HOME_KEY = 'home';

/** The scripts' way to read the note, null when there is none or the browser blocks the storage. */
const READ_NOTE = `let noted = null;
try {
  noted = sessionStorage.getItem(${JSON.stringify(HOME_KEY)});
} catch {}`;

/** The scripts' way to change where links lead: every link a selector finds, so a page may lack it. */
const POINT = `const point = (selector, href) => {
  for (const link of document.querySelectorAll(selector)) link.href = href;
};`;

/** For what the tab's storage holds: the home page and the CV page the sheet's links lead to, or null for the English ones. */
export function wayBack(stored: string | null, routes: Record<string, string>): { home: string; cv: string } | null {
  // By the list's own keys: an inherited name ("toString") is no address on it.
  return stored !== null && Object.keys(routes).includes(stored) ? { home: stored, cv: routes[stored]! } : null;
}

/** Every language but English: its home page, then the CV page its readers get. */
export function wayBackRoutes(): Record<string, string> {
  const others = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);
  return Object.fromEntries(others.map((locale) => [LOCALE_INFO[locale].home, LOCALE_INFO[locale].cv]));
}

/** A home page's note of its own address, for its head: made before a link can be pressed. */
export function noteHomeScript(home: string): string {
  return `try{sessionStorage.setItem(${JSON.stringify(HOME_KEY)},${JSON.stringify(home)})}catch{}`;
}

/**
 * The same note, made again whenever the page is shown. No script runs anew on a page that Back brings up from the
 * browser's cache, and by then another home page may have noted itself.
 */
export function noteAgainScript(home: string): string {
  return `addEventListener("pageshow",()=>{${noteHomeScript(home)}})`;
}

/**
 * The sheet's script, for the end of the page: it points the links it finds there at the noted language's pages. It runs
 * once, as the page loads. So a sheet that Back brings up from the browser's cache keeps the links it was loaded with:
 * right going back step by step, and the earlier language's only after a jump of several steps past a change of language.
 */
export function wayBackScript(routes: Record<string, string>): string {
  return `{
${READ_NOTE}
const wayBack = (${wayBack});
const way = wayBack(noted, ${JSON.stringify(routes)});
${POINT}
if (way) {
  point('.mode-switch a[href="/"]', way.home);
  point('a[href="/cv"]', way.cv);
}
}`;
}

/** The home pages of the languages whose readers get the English CV. Empty while each language has a CV of its own. */
export function borrowedCvHomes(infos: Record<string, Pick<LocaleInfo, 'home' | 'ownCv'>> = LOCALE_INFO): string[] {
  return Object.values(infos).flatMap(({ home, ownCv }) => (ownCv ? [] : [home]));
}

/**
 * The English CV's script, for the end of the page: when the noted home page is one of `homes`, the back link leads
 * there, and "Write to me" to its contact form.
 */
export function cvBackScript(homes: readonly string[]): string {
  return `{
${READ_NOTE}
${POINT}
if (${JSON.stringify(homes)}.includes(noted)) {
  point('.cv-back', noted);
  point('.cv-button', noted + '#contact');
}
}`;
}

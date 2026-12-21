import { ICON_AUTHORS, ICON_SOURCE, type IconAuthor, type IconRef } from '../../data/fantasy-icons';

/** The one shape every vendored file has: a black square behind one white path. Anything else is refused, not guessed at. */
const VENDORED_SVG =
  /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 512 512"><path d="M0 0h512v512H0z"\/><path fill="#fff" d="([-+0-9.,eE MmZzLlHhVvCcSsQqTtAa]+)"\/><\/svg>\s*$/;

/** The folder an icon's file sits in, which names its author. */
const authorOf = (ref: IconRef) => ref.slice(0, ref.indexOf('/')) as IconAuthor;

/** The icon's id in the page's sprite: `'lorc/cat'` gives `'gi-lorc-cat'`. */
export function iconId(ref: IconRef): string {
  return `gi-${ref.replace('/', '-')}`;
}

/** The icon's page on game-icons.net, which the credits link to. */
export function iconPage(ref: IconRef): string {
  return `${ICON_SOURCE.site}/1x1/${ref}.html`;
}

/**
 * A vendored file as a sprite `<symbol>`: only its white path, without the black square behind it and without a fill, so
 * CSS colors it. The recoloring happens here, at build; the file itself stays as the source ships it.
 */
export function iconSymbol(raw: string, id: string): string {
  const d = VENDORED_SVG.exec(raw)?.[1];
  if (d === undefined) throw new Error(`Icon "${id}" isn't a game-icons.net file in the shape the sprite expects`);
  return `<symbol id="${id}" viewBox="0 0 512 512"><path d="${d}"/></symbol>`;
}

export type IconCredit = { name: string; url?: string; icons: { ref: IconRef; page: string }[] };

/** The credits for these icons: one entry per author, in `ICON_AUTHORS` order, only the authors with an icon here. */
export function iconCredits(refs: readonly IconRef[]): IconCredit[] {
  return (Object.keys(ICON_AUTHORS) as IconAuthor[]).flatMap((key) => {
    const icons = refs.filter((ref) => authorOf(ref) === key).map((ref) => ({ ref, page: iconPage(ref) }));
    if (icons.length === 0) return [];
    const author: { name: string; url?: string } = ICON_AUTHORS[key];
    return [{ name: author.name, ...(author.url === undefined ? {} : { url: author.url }), icons }];
  });
}

/**
 * The credits for these icons as one line of plain text, for an image, which can't link to each icon's page: the authors
 * from `iconCredits`, then the site, the license and that the icons are recolored, as the footer says.
 */
export function iconCreditLine(refs: readonly IconRef[]): string {
  const names = iconCredits(refs).map((credit) => credit.name);
  const authors = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('');
  return `Icons made by ${authors}, from ${new URL(ICON_SOURCE.site).host}, ${ICON_SOURCE.license.name}, recolored`;
}

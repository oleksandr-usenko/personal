/**
 * Reading what a built page leads to, for `check-build.ts`: its links to the site's own pages, and the languages its head
 * names for it (translations spec §4 and §8).
 */
import { SITE_URL } from '../src/lib/site';

/** The switches, by their `nav`'s class: the only links that may lead out of a page's language. */
const SWITCHES = ['lang-switch', 'mode-switch'] as const;

export interface SiteLink {
  /** As the page has it: a path, or an address that starts with the site's. */
  href: string;
  /** The switch it stands in, if any. */
  nav?: (typeof SWITCHES)[number];
}

/** What a tag's attribute holds, or undefined when it has none. `&#38;` is how Astro writes an ampersand. */
export function attributeOf(tag: string, name: string): string | undefined {
  const [, double, single] = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag) ?? [];
  return (double ?? single)?.replace(/&(?:amp|#38);/g, '&');
}

/** The page without its comments, scripts and styles, where a tag is only text. */
const markupOf = (html: string) => html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, '');

/** Whether a link leads to this site. "//example.com" and "https://oleksandr-usenko.com.example.com" don't. */
const isSiteLink = (href: string) => /^(?:\/|https?:)/i.test(href) && new URL(href, SITE_URL).origin === SITE_URL;

/** Every link to the site itself, in the page's order. */
export function siteLinksOf(html: string): SiteLink[] {
  const links: SiteLink[] = [];
  // The navs open around a link, one inside the other: on a CV page the language switch stands in the bar's own nav.
  const open: SiteLink['nav'][] = [];
  for (const [tag, name] of markupOf(html).matchAll(/<\/?(nav|a)(?=[\s>])[^>]*>/gi)) {
    if (name!.toLowerCase() === 'a') {
      const href = attributeOf(tag, 'href');
      if (href === undefined || !isSiteLink(href)) continue;
      const nav = open.findLast((kind) => kind !== undefined);
      links.push(nav ? { href, nav } : { href });
    } else if (tag.startsWith('</')) {
      open.pop();
    } else {
      const classes = attributeOf(tag, 'class')?.split(/\s+/) ?? [];
      open.push(SWITCHES.find((kind) => classes.includes(kind)));
    }
  }
  return links;
}

/** The languages a page's head names for it, each with its address: every `link rel="alternate"` with an `hreflang`. */
export function hreflangsOf(html: string): { hreflang: string; href: string }[] {
  return [...markupOf(html).matchAll(/<link\b[^>]*>/gi)].flatMap(([tag]) => {
    const hreflang = attributeOf(tag, 'hreflang');
    if (attributeOf(tag, 'rel')?.toLowerCase() !== 'alternate' || hreflang === undefined) return [];
    return [{ hreflang, href: attributeOf(tag, 'href') ?? '' }];
  });
}

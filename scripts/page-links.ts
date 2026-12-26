/**
 * Reading what a built page leads to, for `check-build.ts`: its links to the site's own pages, where its forms post to,
 * and the languages its head names for it (translations spec §4 and §8).
 */
import { canonicalUrl, SITE_URL } from '../src/lib/site';

/** The switches, by their `nav`'s class: the only links that may lead out of a page's language. */
const SWITCHES = ['lang-switch', 'mode-switch'] as const;

/** An address on a page that leads to this site. */
export interface SiteTarget {
  /** As the page has it: a path, a relative link or a full address. */
  href: string;
  /** The path it leads to, without its query and its hash. */
  path: string;
}

export interface SiteLink extends SiteTarget {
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

/**
 * Where an address on a page leads, read from the page's own address as a browser does, or undefined when it leaves the
 * site: "//example.com" and "https://oleksandr-usenko.com.example.com" do. "http://" and "www." are the site too. One
 * that can't be read as an address at all, such as "https://" alone, is a mistake on the page.
 */
function siteTarget(href: string, page: string): SiteTarget | undefined {
  const url = URL.parse(href, canonicalUrl(page));
  if (!url) throw new Error(`${page} leads to "${href}", which is no address`);
  const { protocol, host, pathname } = url;
  const ours = /^https?:$/.test(protocol) && host.replace(/^www\./, '') === new URL(SITE_URL).host;
  return ours ? { href, path: pathname } : undefined;
}

/** Every link from a page to the site, in the page's order, but for those that only move within the page ("#main"). */
export function siteLinksOf(html: string, page: string): SiteLink[] {
  const links: SiteLink[] = [];
  // The navs open around a link, one inside the other: on a CV page the language switch stands in the bar's own nav.
  const open: SiteLink['nav'][] = [];
  for (const [tag, name] of markupOf(html).matchAll(/<\/?(nav|a)(?=[\s>])[^>]*>/gi)) {
    if (name!.toLowerCase() === 'a') {
      const href = attributeOf(tag, 'href');
      const target = href === undefined || href.startsWith('#') ? undefined : siteTarget(href, page);
      if (!target) continue;
      const nav = open.findLast((kind) => kind !== undefined);
      links.push(nav ? { ...target, nav } : target);
    } else if (tag.startsWith('</')) {
      open.pop();
    } else {
      const classes = attributeOf(tag, 'class')?.split(/\s+/) ?? [];
      open.push(SWITCHES.find((kind) => classes.includes(kind)));
    }
  }
  return links;
}

/** Where a page's forms post to, of those that name an address of the site. */
export function formTargetsOf(html: string, page: string): SiteTarget[] {
  return [...markupOf(html).matchAll(/<form\b[^>]*>/gi)].flatMap(([tag]) => {
    const action = attributeOf(tag, 'action');
    return (action !== undefined && siteTarget(action, page)) || [];
  });
}

/** The languages a page's head names for it, each with its address: every `link rel="alternate"` with an `hreflang`. */
export function hreflangsOf(html: string): { hreflang: string; href: string }[] {
  return [...markupOf(html).matchAll(/<link\b[^>]*>/gi)].flatMap(([tag]) => {
    const hreflang = attributeOf(tag, 'hreflang');
    // `rel` is a list of words.
    const rel = attributeOf(tag, 'rel')?.toLowerCase().split(/\s+/) ?? [];
    if (!rel.includes('alternate') || hreflang === undefined) return [];
    return [{ hreflang, href: attributeOf(tag, 'href') ?? '' }];
  });
}

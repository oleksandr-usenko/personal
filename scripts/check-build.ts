/**
 * Checks the built site against the promises the CV makes about it (site spec §10). Run after `pnpm build`. A home page
 * and a CV page below are each language's own (`build-pages.ts`).
 * - JS budget: each home page and CV page ships at most 10 240 bytes of JavaScript (the plan's figure), counting inline
 *   scripts (not JSON-LD), script files, what an island hydrates with, and every file those import (`js-budget.ts`).
 * - Fantasy JS budget: on every page at or under `/fantasy`, found in the build, the page's own JavaScript (all of it
 *   but the framework runtime, which is what its islands' renderer loads) is at most 30 720 bytes gzipped, and all of
 *   it at most 102 400.
 * - Fantasy noindex: every one of those pages carries a robots meta with `noindex`.
 * - Script files: no page of the main site (the home and CV pages, the 404 page, each language's `/contact/sent`) names
 *   one outside its late template. There a file loads before the first paint, and pushes LCP over its budget whenever
 *   Lighthouse's estimate counts it (ADR 3).
 * - Late scripts: a home page's late template (`LateScripts.astro`) holds exactly two scripts, both files in the build.
 *   Written into the template they would wait too, but weigh in the HTML, which has to fit a first response. No other
 *   page of the main site has the template, and no page in the build has two: the loader takes the first alone, so the
 *   scripts of a second would never run.
 * - Linked stylesheets: each home page and CV page, the 404 page, each language's `/contact/sent` and each fantasy page
 *   link no more of them than their limit, which is what they link today. Astro writes a stylesheet into the page only
 *   while it is under 4 096 bytes; one that outgrows that becomes a file that loads before the first paint, and took `/`
 *   over its LCP budget in ADR 3's forced case while every other check here passed.
 * - Home styles: a home page's HTML holds neither the golden haze's styles (`@view-transition`) nor `site.css`
 *   (`--color-base:`). They reach it in the stylesheet it links, `home.css`: the HTML has to fit a first response (the
 *   next check), and Astro would write either file into it if the page imported that file by itself. The linked
 *   stylesheet holds both of those texts: were one renamed, looking for it in the HTML would pass for nothing.
 * - First response: the HTML of every home page, `/fantasy` and `/fantasy/mounts`, each compressed as LHCI's server
 *   sends it (`first-paint.ts`), is at most 14 200 bytes, so with its headers it fits what Lighthouse's model delivers
 *   in a first response. One byte past that is 150 ms (ADR 3).
 * - Fonts: a home page preloads three, one for each face its first screen is set in: one that comes after the first
 *   paint swaps in and moves the hero. None is over 21 595 bytes. The display font arrives last of what the first paint
 *   waits for, and a larger one takes the page over its LCP budget in ADR 3's forced case.
 * - Sitemap: it lists exactly the home pages and the CV pages.
 * - Canonical: each of those pages names its own canonical URL.
 * - Alternates: each home page names every language's home page in its head, itself included, and English's as the
 *   `x-default`; the CV pages do the same. No other page names any, and no link anywhere names a language off the list.
 * - Links: every link to the site and every address a form posts to, on every built page, leads to a built file or to a
 *   route rendered on demand, so none leads to a language that has no pages yet.
 * - Language: every page at or under another language's home says so in `<html lang>` and `og:locale`, and links only to
 *   that language's pages, outside the language switch and the Formal | Fantasy switch (translations spec §4). The CV its
 *   readers get counts as one of them, also when it is the English one, outside that home.
 * - View transition opt-in: of all the built pages, exactly the home pages and those at or under `/fantasy` carry
 *   `@view-transition` in their styles, inline or in a stylesheet they link (site spec §7.1).
 * - No switch styles on the CV: a CV page's styles never mention `.mode-switch`.
 * - Reveal script: the scripts each home page and `/fantasy` ship for `pagereveal`, run as built (`reveal-harness.ts`),
 *   each play the haze for a visitor from the other, and nothing for a page revealed again with only its referrer to go
 *   by. Between two home pages, which both opt in, the transition is skipped, also when only the referrer tells. A
 *   visitor leaving for the CV gets no transition, so the CV page logs no error for one it can't handle. `/fantasy`'s
 *   copy holds the haze on a first arrival and lets go once the sheet has painted; a home page's never holds, and ships
 *   none of the code for it (no `PerformanceObserver`).
 * - Way back: the script `/fantasy` ships for it (`way-back.ts`), run as built (`way-back-harness.ts`) on the page's own
 *   links, of which it finds those before it. With another language's home page noted, "Formal" leads there and every
 *   link to `/cv` to that language's CV; with nothing noted, or a word that is no address on the list, each stays.
 * - Warm-up: in a home page's styles, the haze's sample (`HazeWarmUp.astro`, the `hw-` rules) holds as many
 *   `color-mix()` as its source, each with a variable in it. Vite's minifier works out a mix of plain colors in advance,
 *   and the browser then draws an ordinary color with another program than the sheet needs.
 * - Career line: a home page's styles keep each `animation-timeline` as a declaration of its own. Vite's minifier folds
 *   one into the `animation` shorthand, where browsers reject it, and the line in Experience no longer fills on scroll.
 *   The end-to-end tests can't see that: the dev server doesn't minify.
 * The pages rendered on demand, `/fantasy/error` and each language's `/contact/error`, aren't in the static build, so
 * nothing here sees them; the end-to-end tests do, but on the dev server, which bundles styles differently.
 * Exits 1, naming each failed check.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, sep } from 'node:path';
import { alternates, DEFAULT_LOCALE, LOCALE_INFO, LOCALES, type TranslatedPage } from '../src/lib/locales';
import type { Arrival } from '../src/lib/mode-switch';
import { canonicalUrl, SITE_URL } from '../src/lib/site';
import { CV_PAGES, HOME_PAGES, INDEXED_PAGES } from './build-pages';
import { DOCUMENT_LIMIT_BYTES, documentBytes, FONT_LIMIT_BYTES, fontPreloadsOf } from './first-paint';
import { earlyScriptFiles, gzipBytes, importsOf, lateTemplates, reachable, resolveImport, scriptsOf } from './js-budget';
import { attributeOf, formTargetsOf, hreflangsOf, siteLinksOf } from './page-links';
import { colorMixesOf, stylesOf } from './page-styles';
import { runReveal } from './reveal-harness';
import { requireBuild, STATIC_DIR, staticFileFor } from './static-files';
import { runInTab } from './way-back-harness';

const JS_BUDGET_BYTES = 10_240;
const FANTASY_OWN_JS_GZIP_BYTES = 30_720;
const FANTASY_TOTAL_JS_GZIP_BYTES = 102_400;
const FANTASY_ROOT = '/fantasy';
const SENT_PAGES = LOCALES.map((locale) => LOCALE_INFO[locale].contactSent);
/** The built pages of the main site, but the ones that are only screenshotted. */
const MAIN_SITE_PAGES = [...INDEXED_PAGES, '/404', ...SENT_PAGES];
/** How many stylesheets a page may link: as many as it does today. */
const STYLESHEET_LIMITS: Record<string, number> = {
  ...Object.fromEntries(INDEXED_PAGES.map((page) => [page, 1])),
  '/404': 0,
  ...Object.fromEntries(SENT_PAGES.map((page) => [page, 0])),
};
const FANTASY_STYLESHEET_LIMIT = 1;
/** The pages whose HTML has to fit a first response: near the line, with no room in ADR 3's forced case for a round trip. */
const FIRST_RESPONSE_PAGES = [...HOME_PAGES, '/fantasy', '/fantasy/mounts'];
/** The routes rendered on demand, which a page may lead to or a form post to, and the static build doesn't hold. */
const ON_DEMAND_ROUTES = [
  '/api/contact',
  ...LOCALES.map((locale) => LOCALE_INFO[locale].contactError),
  `${FANTASY_ROOT}/error`,
];
/** What a home page's late template holds: the contact form's script, and the covers' with the haze's warm-up. */
const HOME_LATE_SCRIPTS = 2;
/** The fonts a home page preloads: Cormorant Garamond 600, Karla 400 and 600. */
const HOME_FONTS = 3;
/** What a home page's linked stylesheet carries and its HTML may not, each by a text only that file has. */
const LINKED_ON_HOME = { 'haze.css': '@view-transition', 'site.css': '--color-base:' };

/** The haze's sample on the home page, whose styles the build must leave as they are. */
const WARM_UP = new URL('../src/components/HazeWarmUp.astro', import.meta.url);

const failures: string[] = [];

function readBuilt(urlPath: string): string {
  const file = staticFileFor(urlPath);
  if (!file) throw new Error(`${urlPath} is not in the build`);
  return readFileSync(file, 'utf8');
}

/**
 * What a page loads: its inline scripts' bodies, every script file it reaches (by URL path, with its source), and the
 * part of those its islands' renderers reach, the framework runtime. A page without an island has no runtime.
 */
function pageScripts(pagePath: string): { inline: string[]; files: Map<string, string>; runtime: Map<string, string> } {
  const { inline, srcs, renderers } = scriptsOf(readBuilt(pagePath));
  const entries = [
    ...srcs.map((src) => resolveImport(src, pagePath)),
    ...inline.flatMap((body) => importsOf(body).map((specifier) => resolveImport(specifier, pagePath))),
  ];
  const runtime = reachable(renderers.map((url) => resolveImport(url, pagePath)), readBuilt);
  return { inline, files: reachable(entries, readBuilt), runtime };
}

function checkJsBudget(): void {
  for (const page of INDEXED_PAGES) {
    const { inline, files } = pageScripts(page);
    const bytes = [...inline, ...files.values()].reduce((sum, code) => sum + Buffer.byteLength(code), 0);
    console.log(`JS budget: ${page} loads ${bytes} bytes of JavaScript (limit ${JS_BUDGET_BYTES}).`);
    if (bytes > JS_BUDGET_BYTES) failures.push(`JS budget: ${page} loads ${bytes} bytes, over ${JS_BUDGET_BYTES}.`);
  }
}

function checkScriptFiles(): void {
  for (const page of MAIN_SITE_PAGES) {
    for (const file of earlyScriptFiles(readBuilt(page))) {
      failures.push(`Script files: ${page} loads ${file} before the first paint.`);
    }
  }
}

function checkLateScripts(): void {
  for (const page of builtPages()) {
    const { length } = lateTemplates(readBuilt(page));
    if (length > 1) failures.push(`Late scripts: ${page} has ${length} late templates, and only the first one's scripts run.`);
  }
  for (const page of MAIN_SITE_PAGES) {
    const templates = lateTemplates(readBuilt(page));
    if (HOME_PAGES.includes(page)) {
      const held = templates[0] ?? [];
      const files = held.filter(({ src }) => src !== undefined && staticFileFor(src));
      if (held.length !== HOME_LATE_SCRIPTS || files.length !== HOME_LATE_SCRIPTS) {
        failures.push(
          `Late scripts: ${page} holds ${held.length} scripts in its template, expected ${HOME_LATE_SCRIPTS} files.`,
        );
      }
    } else if (templates.length > 0) {
      failures.push(`Late scripts: ${page} has the late template, expected none.`);
    }
  }
}

/** Every page in the build, by its address, found by walking the static folder for HTML files. */
function builtPages(): string[] {
  return readdirSync(STATIC_DIR, { recursive: true, encoding: 'utf8' })
    .map((file) => `/${file.split(sep).join('/')}`)
    .filter((file) => file.endsWith('.html'))
    .map((file) => file.replace(/\/index\.html$/, '').replace(/\.html$/, '') || '/')
    .sort();
}

/** Every built page at `/fantasy` or under it. */
function fantasyPages(): string[] {
  const pages = builtPages().filter((page) => page === FANTASY_ROOT || page.startsWith(`${FANTASY_ROOT}/`));
  if (!pages.includes(FANTASY_ROOT)) throw new Error(`${FANTASY_ROOT} is not in the build`);
  return pages;
}

function checkFantasyJsBudget(): void {
  for (const page of fantasyPages()) {
    const { inline, files, runtime } = pageScripts(page);
    const own = gzipBytes([...inline, ...[...files].filter(([path]) => !runtime.has(path)).map(([, code]) => code)]);
    const total = gzipBytes([...inline, ...files.values()]);
    console.log(
      `Fantasy JS budget: ${page} loads ${own} bytes gzipped of its own JavaScript (limit ${FANTASY_OWN_JS_GZIP_BYTES}) ` +
        `and ${total} in all (limit ${FANTASY_TOTAL_JS_GZIP_BYTES}).`,
    );
    if (own > FANTASY_OWN_JS_GZIP_BYTES) {
      failures.push(`Fantasy JS budget: ${page} loads ${own} bytes gzipped of its own, over ${FANTASY_OWN_JS_GZIP_BYTES}.`);
    }
    if (total > FANTASY_TOTAL_JS_GZIP_BYTES) {
      failures.push(`Fantasy JS budget: ${page} loads ${total} bytes gzipped in all, over ${FANTASY_TOTAL_JS_GZIP_BYTES}.`);
    }
  }
}

function checkFantasyNoindex(): void {
  for (const page of fantasyPages()) {
    const tag = /<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/i.exec(readBuilt(page))?.[0];
    const content = tag ? /\bcontent\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1] : undefined;
    if (!content?.split(/[\s,]+/).includes('noindex')) {
      failures.push(`Search: ${page} has ${tag ? `robots "${content ?? ''}"` : 'no robots meta'}, expected one with noindex.`);
    }
  }
}

function locsIn(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => match[1]!);
}

function checkSitemap(): void {
  const listed = locsIn(readBuilt('/sitemap-index.xml')).flatMap((sitemap) => locsIn(readBuilt(new URL(sitemap).pathname)));
  const expected = INDEXED_PAGES.map(canonicalUrl);
  const same = listed.length === expected.length && [...listed].sort().every((url, i) => url === [...expected].sort()[i]);
  if (!same) failures.push(`Sitemap: lists ${JSON.stringify(listed)}, expected exactly ${JSON.stringify(expected)}.`);
}

function checkCanonical(): void {
  for (const page of INDEXED_PAGES) {
    const tag = /<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i.exec(readBuilt(page))?.[0];
    const href = tag ? /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1] : undefined;
    if (href !== canonicalUrl(page)) failures.push(`Canonical: ${page} names ${href ?? 'none'}, expected ${canonicalUrl(page)}.`);
  }
}

function checkAlternates(): void {
  const known = alternates('home').map(({ hreflang }) => hreflang);
  const inHead = (page: TranslatedPage) =>
    alternates(page).map(({ hreflang, path }) => ({ hreflang, href: canonicalUrl(path) }));
  for (const page of builtPages()) {
    const html = readBuilt(page);
    const expected = HOME_PAGES.includes(page) ? inHead('home') : CV_PAGES.includes(page) ? inHead('cv') : [];
    const named = hreflangsOf(html);
    if (JSON.stringify(named) !== JSON.stringify(expected)) {
      failures.push(`Alternates: ${page} names ${JSON.stringify(named)}, expected ${JSON.stringify(expected)}.`);
    }
    // The language switch's links carry one too.
    for (const [tag] of html.matchAll(/<\w[^>]*\shreflang\s*=[^>]*>/gi)) {
      const hreflang = attributeOf(tag, 'hreflang');
      if (!hreflang || !known.includes(hreflang)) failures.push(`Alternates: ${page} names "${hreflang}", no language of the site.`);
    }
  }
}

function checkLinks(): void {
  for (const page of builtPages()) {
    const html = readBuilt(page);
    const targets = [...siteLinksOf(html, page), ...formTargetsOf(html, page)];
    for (const [href, path] of new Map(targets.map((target) => [target.href, target.path]))) {
      if (staticFileFor(path) || ON_DEMAND_ROUTES.includes(path)) continue;
      failures.push(`Links: ${page} leads to ${href}, which is neither in the build nor rendered on demand.`);
    }
  }
}

function checkPageLanguage(): void {
  for (const locale of LOCALES.filter((other) => other !== DEFAULT_LOCALE)) {
    const { home, cv, lang, ogLocale } = LOCALE_INFO[locale];
    const inside = (path: string) => path === home || path.startsWith(`${home}/`);
    const pages = builtPages().filter(inside);
    if (!pages.includes(home)) throw new Error(`${home} is not in the build`);
    for (const page of pages) {
      const html = readBuilt(page);
      const htmlLang = attributeOf(/<html\b[^>]*>/i.exec(html)?.[0] ?? '', 'lang');
      if (htmlLang !== lang) failures.push(`Language: ${page} has <html lang="${htmlLang}">, expected "${lang}".`);
      const meta = /<meta\b[^>]*\sproperty\s*=\s*["']og:locale["'][^>]*>/i.exec(html)?.[0] ?? '';
      const named = attributeOf(meta, 'content');
      if (named !== ogLocale) failures.push(`Language: ${page} has og:locale ${named ?? 'none'}, expected ${ogLocale}.`);
      for (const { href, path, nav } of siteLinksOf(html, page)) {
        // A file isn't a page, and a CV borrowed from English isn't under the home.
        if (nav || extname(path) !== '' || path.startsWith('/_astro/') || inside(path) || path === cv) continue;
        failures.push(`Language: ${page} leads to ${href}, out of its language.`);
      }
    }
  }
}

function checkLinkedStylesheets(): void {
  const fantasyLimits = fantasyPages().map((page) => [page, FANTASY_STYLESHEET_LIMIT] as const);
  for (const [page, limit] of [...Object.entries(STYLESHEET_LIMITS), ...fantasyLimits]) {
    const { hrefs } = stylesOf(readBuilt(page));
    if (hrefs.length > limit) {
      failures.push(`Stylesheets: ${page} links ${hrefs.length}, over its limit of ${limit}: ${hrefs.join(', ')}.`);
    }
  }
}

/** Astro writes a small stylesheet that pages share into the HTML of each: a home page's has to fit a first response. */
function checkHomeStyles(): void {
  for (const page of HOME_PAGES) {
    const { inline, hrefs } = stylesOf(readBuilt(page));
    const linked = hrefs.map(readBuilt).join('\n');
    for (const [file, text] of Object.entries(LINKED_ON_HOME)) {
      if (inline.join('\n').includes(text)) {
        failures.push(`Home styles: ${page}'s HTML carries \`${text}\`, so ${file} is written into the page, not linked.`);
      } else if (!linked.includes(text)) {
        failures.push(`Home styles: ${page}'s linked stylesheet has no \`${text}\`, the text this check knows ${file} by.`);
      }
    }
  }
}

function checkFirstResponse(): void {
  for (const page of FIRST_RESPONSE_PAGES) {
    const bytes = documentBytes(readBuilt(page));
    console.log(`First response: ${page} is ${bytes} bytes of compressed HTML (limit ${DOCUMENT_LIMIT_BYTES}).`);
    if (bytes > DOCUMENT_LIMIT_BYTES) {
      failures.push(`First response: ${page} is ${bytes} bytes of compressed HTML, over ${DOCUMENT_LIMIT_BYTES}.`);
    }
  }
}

function checkFonts(): void {
  for (const page of HOME_PAGES) {
    const fonts = fontPreloadsOf(readBuilt(page));
    if (fonts.length !== HOME_FONTS) {
      failures.push(`Fonts: ${page} preloads ${fonts.length} fonts, expected ${HOME_FONTS}.`);
    }
    for (const font of fonts) {
      const file = staticFileFor(font);
      if (!file) throw new Error(`${font} is not in the build`);
      const { size } = statSync(file);
      if (size > FONT_LIMIT_BYTES) failures.push(`Fonts: ${page} preloads ${font}, ${size} bytes, over ${FONT_LIMIT_BYTES}.`);
    }
  }
}

/** All the CSS a page gets: its inline styles, and each stylesheet it links. */
function pageStyles(pagePath: string): string {
  const { inline, hrefs } = stylesOf(readBuilt(pagePath));
  return [...inline, ...hrefs.map(readBuilt)].join('\n');
}

function checkTransitionOptIn(): void {
  const allowed = [...HOME_PAGES, ...fantasyPages()];
  for (const page of builtPages()) {
    const optsIn = pageStyles(page).includes('@view-transition');
    if (optsIn && !allowed.includes(page)) failures.push(`View transition: ${page} opts in, and it may not.`);
    if (!optsIn && allowed.includes(page)) failures.push(`View transition: ${page} doesn't opt in, and it should.`);
  }
}

function checkNoSwitchOnCv(): void {
  for (const page of CV_PAGES) {
    if (pageStyles(page).includes('.mode-switch')) failures.push(`Switch styles: ${page}'s styles mention .mode-switch.`);
  }
}

/** The copies of the reveal script a visitor gets: bundling must not have left one calling something it doesn't ship. */
function checkRevealScript(): void {
  for (const home of HOME_PAGES) {
    checkRevealOn(FANTASY_ROOT, home, 'into-fantasy');
    checkRevealOn(home, FANTASY_ROOT, 'into-formal');
  }
}

function checkRevealOn(page: string, from: string, arrival: Arrival): void {
  const source = pageScripts(page).inline.find((body) => body.includes("addEventListener('pagereveal'"));
  if (source === undefined) throw new Error(`${page} has no inline script for pagereveal`);
  const setup = { pathname: page, origin: SITE_URL, referrer: '' };
  const expectReveal = <T>(when: string, actual: T, expected: T) => {
    if (JSON.stringify(actual) === JSON.stringify(expected)) return;
    failures.push(`Reveal script: ${page}, ${when}: ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}.`);
  };
  const played = { types: [arrival], skipped: 0, readyCaught: 0, arrival };
  const skipped = { types: [], skipped: 1, readyCaught: 1, arrival: 'none' };

  const arriveFrom = (path: string) =>
    runReveal(source, { ...setup, navigation: { activation: { from: { url: `${SITE_URL}${path}` } } } });
  const referredFrom = (path: string) =>
    runReveal(source, { ...setup, referrer: `${SITE_URL}${path}`, navigationType: 'navigate' });
  const told = arriveFrom(from);
  expectReveal(`from ${from} by the Navigation API`, told.fire(true), played);
  const guessing = referredFrom(from);
  expectReveal(`from ${from} by the referrer`, guessing.fire(true), played);
  const holds = page === FANTASY_ROOT;
  expectReveal(`the haze held on a first arrival from ${from}`, guessing.held(), holds);
  guessing.paint();
  expectReveal('the haze held once the page has painted', guessing.held(), false);
  if (!holds && source.includes('PerformanceObserver')) {
    failures.push(`Reveal script: ${page} ships the code that holds the haze, and it never holds.`);
  }
  expectReveal('revealed again', guessing.fire(true), skipped);

  const leaveFor = (path: string) => told.leave(true, { entry: { url: `${SITE_URL}${path}` } });
  expectReveal('leaving for /cv', leaveFor('/cv'), { skipped: 1, readyCaught: 1 });
  expectReveal(`leaving for ${from}`, leaveFor(from), { skipped: 0, readyCaught: 0 });
  if (page === FANTASY_ROOT) return;
  for (const other of HOME_PAGES.filter((home) => home !== page)) {
    expectReveal(`from ${other}`, arriveFrom(other).fire(true), skipped);
    expectReveal(`from ${other} by the referrer`, referredFrom(other).fire(true), skipped);
    expectReveal(`leaving for ${other}`, leaveFor(other), { skipped: 1, readyCaught: 1 });
  }
}

/** The copy of the sheet's script a visitor gets, on the sheet's own links: it finds them by how the page is written. */
function checkWayBack(): void {
  const html = readBuilt(FANTASY_ROOT);
  const source = scriptsOf(html).inline.find((body) => body.includes('sessionStorage'));
  if (source === undefined) throw new Error(`${FANTASY_ROOT} has no inline script that reads the tab's storage`);
  const built = siteLinksOf(html, FANTASY_ROOT);
  // It runs as soon as the browser reaches it, when no link after it is on the page yet.
  const reached = siteLinksOf(html.slice(0, html.indexOf(source)), FANTASY_ROOT).length;
  const english = LOCALE_INFO[DEFAULT_LOCALE];
  const expectLinks = (noted: string | null, { home, cv }: { home: string; cv: string }) => {
    const links = built.map(({ href, nav }) => ({ href, within: nav ? `.${nav}` : '' }));
    runInTab(source, { noted }, links.slice(0, reached));
    const expected = built.map(({ href, nav }) =>
      href === english.home && nav === 'mode-switch' ? home : href === english.cv ? cv : href,
    );
    for (const wanted of [home, cv]) {
      if (!expected.includes(wanted)) failures.push(`Way back: ${FANTASY_ROOT} has no link that could lead to ${wanted}.`);
    }
    for (const [at, { href }] of links.entries()) {
      if (href === expected[at]) continue;
      const link = `its link to ${built[at]!.href} leads to ${href}, expected ${expected[at]}`;
      failures.push(`Way back: ${FANTASY_ROOT} with ${JSON.stringify(noted)} noted: ${link}.`);
    }
  };
  for (const locale of LOCALES) expectLinks(LOCALE_INFO[locale].home, LOCALE_INFO[locale]);
  for (const noted of [null, 'toString']) expectLinks(noted, english);
}

function checkWarmUp(): void {
  const written = colorMixesOf(stylesOf(readFileSync(WARM_UP, 'utf8')).inline.join('\n')).length;
  if (written === 0) throw new Error('the warm-up mixes no color');
  for (const page of HOME_PAGES) {
    const rules = [...pageStyles(page).matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter((rule) => rule[1]!.includes('.hw-'));
    const kept = rules.flatMap((rule) => colorMixesOf(rule[2]!)).filter((mix) => mix.includes('var(')).length;
    if (kept !== written) {
      failures.push(`Warm-up: ${page}'s styles keep ${kept} of the sample's ${written} color mixes with a variable.`);
    }
  }
}

function checkCareerLine(): void {
  for (const page of HOME_PAGES) {
    const css = pageStyles(page).replace(/\s+/g, '');
    for (const timeline of ['--roles', 'view()']) {
      // After a brace or a semicolon it is a declaration; after a parenthesis it is only the `@supports` condition.
      const kept = [';', '{'].some((before) => css.includes(`${before}animation-timeline:${timeline}`));
      if (!kept) failures.push(`Career line: ${page} lost \`animation-timeline: ${timeline}\`.`);
    }
  }
}

requireBuild();
for (const check of [
  checkJsBudget,
  checkScriptFiles,
  checkLateScripts,
  checkFantasyJsBudget,
  checkFantasyNoindex,
  checkLinkedStylesheets,
  checkHomeStyles,
  checkFirstResponse,
  checkFonts,
  checkSitemap,
  checkCanonical,
  checkAlternates,
  checkLinks,
  checkPageLanguage,
  checkTransitionOptIn,
  checkNoSwitchOnCv,
  checkRevealScript,
  checkWayBack,
  checkWarmUp,
  checkCareerLine,
]) {
  try {
    check();
  } catch (error) {
    failures.push(`${check.name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}
console.log(
  "Build checks passed: JS budgets, no script file before the main site's first paint, the home pages' late scripts, " +
    "noindex on fantasy pages, linked stylesheets, the home pages' styles out of their HTML, their fonts, the first " +
    "response of the home pages, the sheet and the mounts tab, sitemap, canonical URLs, each page's languages, links " +
    'that lead somewhere, translated pages that stay in their language, the view transition only on the home and ' +
    "fantasy pages, no switch styles on the CV, the reveal script and its hold, the sheet's way back, the haze's " +
    'warm-up, the career line.',
);

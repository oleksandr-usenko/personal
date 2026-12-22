/**
 * Checks the built site against the promises the CV makes about it (site spec §10). Run after `pnpm build`.
 * - JS budget: each of `/` and `/cv` ships at most 10 240 bytes of JavaScript (the plan's figure), counting inline
 *   scripts (not JSON-LD), script files, what an island hydrates with, and every file those import (`js-budget.ts`).
 * - Fantasy JS budget: on every page at or under `/fantasy`, found in the build, the page's own JavaScript (all of it
 *   but the framework runtime, which is what its islands' renderer loads) is at most 30 720 bytes gzipped, and all of
 *   it at most 102 400.
 * - Fantasy noindex: every one of those pages carries a robots meta with `noindex`.
 * - No fantasy in the main site's scripts: no script file `/` or `/cv` loads mentions fantasy mode, in its path or its
 *   content. The HTML and inline scripts are left out: the end-to-end tests check the HTML.
 * - Sitemap: it lists exactly the home page and the CV.
 * - Canonical: each of those pages names its own canonical URL.
 * Exits 1, naming each failed check.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { canonicalUrl } from '../src/lib/site';
import { fantasyFiles, gzipBytes, importsOf, reachable, resolveImport, scriptsOf } from './js-budget';
import { requireBuild, STATIC_DIR, staticFileFor } from './static-files';

const JS_BUDGET_BYTES = 10_240;
const FANTASY_OWN_JS_GZIP_BYTES = 30_720;
const FANTASY_TOTAL_JS_GZIP_BYTES = 102_400;
const PAGES = ['/', '/cv'];
const FANTASY_ROOT = '/fantasy';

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
  for (const page of PAGES) {
    const { inline, files } = pageScripts(page);
    const bytes = [...inline, ...files.values()].reduce((sum, code) => sum + Buffer.byteLength(code), 0);
    console.log(`JS budget: ${page} loads ${bytes} bytes of JavaScript (limit ${JS_BUDGET_BYTES}).`);
    if (bytes > JS_BUDGET_BYTES) failures.push(`JS budget: ${page} loads ${bytes} bytes, over ${JS_BUDGET_BYTES}.`);
  }
}

/** The main site's scripts carry nothing of fantasy mode, a chunk they share with its pages included. */
function checkNoFantasyScripts(): void {
  for (const page of PAGES) {
    for (const file of fantasyFiles(pageScripts(page).files)) {
      failures.push(`Fantasy in scripts: ${page} loads ${file}, which mentions fantasy mode.`);
    }
  }
}

/** Every built page at `/fantasy` or under it, found by walking the build's `fantasy` folder for HTML files. */
function fantasyPages(): string[] {
  const folder = join(STATIC_DIR, 'fantasy');
  if (!existsSync(folder)) throw new Error(`${FANTASY_ROOT} is not in the build`);
  const pages = readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .map((file) => file.split(sep).join('/'))
    .filter((file) => file.endsWith('.html'))
    .map((file) => `${FANTASY_ROOT}/${file}`.replace(/\/index\.html$/, '').replace(/\.html$/, ''))
    .sort();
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
  const expected = PAGES.map(canonicalUrl);
  const same = listed.length === expected.length && [...listed].sort().every((url, i) => url === [...expected].sort()[i]);
  if (!same) failures.push(`Sitemap: lists ${JSON.stringify(listed)}, expected exactly ${JSON.stringify(expected)}.`);
}

function checkCanonical(): void {
  for (const page of PAGES) {
    const tag = /<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i.exec(readBuilt(page))?.[0];
    const href = tag ? /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1] : undefined;
    if (href !== canonicalUrl(page)) failures.push(`Canonical: ${page} names ${href ?? 'none'}, expected ${canonicalUrl(page)}.`);
  }
}

requireBuild();
for (const check of [
  checkJsBudget,
  checkNoFantasyScripts,
  checkFantasyJsBudget,
  checkFantasyNoindex,
  checkSitemap,
  checkCanonical,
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
console.log("Build checks passed: JS budgets, no fantasy in the main site's scripts, noindex on fantasy pages, sitemap, canonical URLs.");

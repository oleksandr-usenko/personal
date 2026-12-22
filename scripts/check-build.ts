/**
 * Checks the built site against the promises the CV makes about it (site spec §10). Run after `pnpm build`.
 * - JS budget: each of `/` and `/cv` ships at most 10 240 bytes of JavaScript (the plan's figure), counting inline
 *   scripts (not JSON-LD), script files, what an island hydrates with, and every file those import (`js-budget.ts`).
 * - Sitemap: it lists exactly the home page and the CV.
 * - Canonical: each of those pages names its own canonical URL.
 * - Career line: the home page's styles keep each `animation-timeline` as a declaration of its own. Vite's minifier folds
 *   one into the `animation` shorthand, where browsers reject it, and the line in Experience no longer fills on scroll.
 *   The end-to-end tests can't see that: the dev server doesn't minify.
 * Exits 1, naming each failed check.
 */
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { canonicalUrl } from '../src/lib/site';
import { importsOf, scriptsOf } from './js-budget';
import { stylesOf } from './page-styles';
import { requireBuild, staticFileFor } from './static-files';

const JS_BUDGET_BYTES = 10_240;
const PAGES = ['/', '/cv'];

const failures: string[] = [];

function readBuilt(urlPath: string): string {
  const file = staticFileFor(urlPath);
  if (!file) throw new Error(`${urlPath} is not in the build`);
  return readFileSync(file, 'utf8');
}

/** The URL path a specifier points to, from the script at `fromPath`. */
function resolveSpecifier(specifier: string, fromPath: string): string {
  if (specifier.startsWith('/')) return specifier;
  if (specifier.startsWith('./') || specifier.startsWith('../')) return posix.resolve(posix.dirname(fromPath), specifier);
  throw new Error(`can't follow the import "${specifier}" in ${fromPath}`);
}

/** Bytes of JavaScript a page loads: its inline scripts and every script file it reaches. */
function pageJsBytes(pagePath: string): number {
  const html = readBuilt(pagePath);
  const files = new Set<string>();
  let bytes = 0;

  function load(path: string): void {
    if (files.has(path)) return;
    files.add(path);
    const source = readBuilt(path);
    bytes += Buffer.byteLength(source);
    follow(source, path);
  }

  function follow(code: string, fromPath: string): void {
    for (const specifier of importsOf(code)) load(resolveSpecifier(specifier, fromPath));
  }

  const { inline, srcs } = scriptsOf(html);
  for (const body of inline) {
    bytes += Buffer.byteLength(body);
    follow(body, pagePath);
  }
  for (const src of srcs) load(resolveSpecifier(src, pagePath));
  return bytes;
}

function checkJsBudget(): void {
  for (const page of PAGES) {
    const bytes = pageJsBytes(page);
    console.log(`JS budget: ${page} loads ${bytes} bytes of JavaScript (limit ${JS_BUDGET_BYTES}).`);
    if (bytes > JS_BUDGET_BYTES) failures.push(`JS budget: ${page} loads ${bytes} bytes, over ${JS_BUDGET_BYTES}.`);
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

function checkCareerLine(): void {
  const { inline, hrefs } = stylesOf(readBuilt('/'));
  const css = [...inline, ...hrefs.map((href) => readBuilt(resolveSpecifier(href, '/')))].join('\n').replace(/\s+/g, '');
  for (const timeline of ['--roles', 'view()']) {
    // After a brace or a semicolon it is a declaration; after a parenthesis it is only the `@supports` condition.
    if (![';', '{'].some((before) => css.includes(`${before}animation-timeline:${timeline}`))) failures.push(`Career line: / lost \`animation-timeline: ${timeline}\`.`);
  }
}

requireBuild();
for (const check of [checkJsBudget, checkSitemap, checkCanonical, checkCareerLine]) {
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
console.log('Build checks passed: JS budget, sitemap, canonical URLs, career line.');

/**
 * Reading what JavaScript a built page loads, for `check-build.ts`'s budgets (site spec §10): `/` and `/cv` ship no
 * framework JavaScript (the plan caps each at 10 240 bytes); a fantasy page's own code is counted apart from the
 * framework runtime its islands' renderer loads, both gzipped.
 */
import { posix } from 'node:path';
import { gzipSync } from 'node:zlib';

/** The specifiers a script imports: static imports and re-exports, and dynamic imports in quotes or backticks. */
export function importsOf(code: string): string[] {
  const found: string[] = [];
  const patterns = [
    /\b(?:import|export)\s*(?:[\w$*{}\s,]*?\bfrom\s*)?["']([^"']+)["']/g,
    // Vite's minifier writes a lazy chunk's import with backticks.
    /\bimport\s*\(\s*(["'`])([^"'`]+)\1\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of code.matchAll(pattern)) found.push(match[match.length - 1]!);
  }
  return found;
}

/**
 * A page's scripts: the bodies of inline scripts (JSON-LD is data, not code) and the URLs of the script files it
 * loads, including what an Astro island fetches when it hydrates. `renderers` are the islands' renderer URLs, the
 * framework's entry, which `srcs` lists too.
 */
export function scriptsOf(html: string): { inline: string[]; srcs: string[]; renderers: string[] } {
  const inline: string[] = [];
  const srcs: string[] = [];
  const renderers: string[] = [];
  for (const [, attributes = '', body = ''] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\btype\s*=\s*["']?application\/ld\+json/i.test(attributes)) continue;
    const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attributes)?.[1];
    if (src) srcs.push(src);
    else inline.push(body);
  }
  for (const [, attributes = ''] of html.matchAll(/<astro-island\b([^>]*)>/gi)) {
    for (const name of ['component-url', 'renderer-url', 'before-hydration-url']) {
      const url = new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(attributes)?.[1];
      if (!url) continue;
      srcs.push(url);
      if (name === 'renderer-url') renderers.push(url);
    }
  }
  return { inline, srcs, renderers };
}

/** The URL path a specifier points to, from the script or page at `fromPath`. */
export function resolveImport(specifier: string, fromPath: string): string {
  if (specifier.startsWith('/')) return specifier;
  if (specifier.startsWith('./') || specifier.startsWith('../')) return posix.resolve(posix.dirname(fromPath), specifier);
  throw new Error(`can't follow the import "${specifier}" in ${fromPath}`);
}

/**
 * Every script file reached from `entries` (URL paths) by following their imports, static and dynamic, each with its
 * source as `read` gives it. No entries reach nothing.
 */
export function reachable(entries: string[], read: (path: string) => string): Map<string, string> {
  const files = new Map<string, string>();
  const pending = [...entries];
  for (let path = pending.pop(); path !== undefined; path = pending.pop()) {
    if (files.has(path)) continue;
    const source = read(path);
    files.set(path, source);
    for (const specifier of importsOf(source)) pending.push(resolveImport(specifier, path));
  }
  return files;
}

/** The script files (URL path to source) that mention fantasy mode, in their path or their content. */
export function fantasyFiles(files: Map<string, string>): string[] {
  return [...files].filter(([path, source]) => /fantasy/i.test(path) || /fantasy/i.test(source)).map(([path]) => path);
}

/** The sum of each source's gzipped size, in bytes: each file goes over the wire compressed on its own. */
export function gzipBytes(sources: Iterable<string>): number {
  let bytes = 0;
  for (const source of sources) bytes += gzipSync(source).length;
  return bytes;
}

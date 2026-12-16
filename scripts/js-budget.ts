/**
 * Reading what JavaScript a built page loads, for `check-build.ts`'s budget (site spec §10: `/` and `/cv` ship no
 * framework JavaScript; the plan caps each at 10 240 bytes).
 */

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
 * loads, including what an Astro island fetches when it hydrates.
 */
export function scriptsOf(html: string): { inline: string[]; srcs: string[] } {
  const inline: string[] = [];
  const srcs: string[] = [];
  for (const [, attributes = '', body = ''] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\btype\s*=\s*["']?application\/ld\+json/i.test(attributes)) continue;
    const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attributes)?.[1];
    if (src) srcs.push(src);
    else inline.push(body);
  }
  for (const [, attributes = ''] of html.matchAll(/<astro-island\b([^>]*)>/gi)) {
    for (const name of ['component-url', 'renderer-url', 'before-hydration-url']) {
      const url = new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(attributes)?.[1];
      if (url) srcs.push(url);
    }
  }
  return { inline, srcs };
}

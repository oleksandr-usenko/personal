/**
 * Reading a built page's styles, for `check-build.ts`: the bodies of its `<style>` elements, and the addresses of the
 * stylesheets it links.
 */
export function stylesOf(html: string): { inline: string[]; hrefs: string[] } {
  const inline = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((match) => match[1]!);
  const hrefs = [...html.matchAll(/<link\b[^>]*>/gi)].flatMap(([tag]) => {
    if (!/\brel\s*=\s*["']?stylesheet\b/i.test(tag)) return [];
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    return href ? [href] : [];
  });
  return { inline, hrefs };
}

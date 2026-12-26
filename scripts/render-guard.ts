/**
 * Opens a page that is about to be printed or screenshotted, and refuses one that isn't drawn as the site means it, for
 * `render-assets.ts`: a CV in a fallback font must never ship. A module of its own, so that `render-guard.spec.ts` can
 * run it on small pages.
 * It judges the fonts the text is drawn in, not whether every face loaded. Astro puts a fallback face beside each web
 * font (`src: local("Arial")`), which the browser tries whenever it lays the page out before the web font is ready.
 * Where there is no Arial, as on CI's runner, that face stays failed though the web font then draws all the text.
 * Three things it can't see: a character that no installed font has either, which the web font draws as its own empty
 * box; text inside an iframe; and the letter a `::first-letter` styles.
 */
import type { CDPSession, Page } from '@playwright/test';

/** A node as the DevTools protocol describes it. */
type DomNode = Awaited<ReturnType<typeof documentNode>>;

async function documentNode(devtools: CDPSession) {
  return (await devtools.send('DOM.getDocument', { depth: -1, pierce: true })).root;
}

/**
 * The nodes under this one that hold text: text nodes, shadow trees' too, and what a style sheet adds (`::before`). The
 * protocol doesn't list a `::first-letter`, so its letter would go unread; no page here has one.
 */
function textNodes(node: DomNode, parent = node): { node: DomNode; parent: DomNode }[] {
  if (node.nodeType === 3 || node.pseudoType) return [{ node, parent }];
  const inside = [...(node.children ?? []), ...(node.pseudoElements ?? []), ...(node.shadowRoots ?? [])];
  return inside.flatMap((child) => textNodes(child, node));
}

/** The text a node draws, quoted; for what a style sheet adds, also where it adds it. */
async function describeText(devtools: CDPSession, node: DomNode, parent: DomNode): Promise<string> {
  if (!node.pseudoType) return JSON.stringify(node.nodeValue.replace(/\s+/g, ' ').trim());
  const { computedStyle } = await devtools.send('CSS.getComputedStyleForNode', { nodeId: node.nodeId });
  const content = computedStyle.find(({ name }) => name === 'content')?.value;
  return `${parent.localName}::${node.pseudoType} ${content}`;
}

/**
 * Every text on the page with a glyph from a font the page didn't load itself, and that font. The session stays open
 * and ends with the page: detaching it would also drop the media the page emulates, print for the CV.
 */
export async function drawnInOtherFonts(page: Page): Promise<string[]> {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('DOM.enable');
  await devtools.send('CSS.enable');
  const found: string[] = [];
  for (const { node, parent } of textNodes(await documentNode(devtools))) {
    const { fonts } = await devtools.send('CSS.getPlatformFontsForNode', { nodeId: node.nodeId });
    for (const { familyName, glyphCount } of fonts.filter((font) => !font.isCustomFont)) {
      const glyphs = glyphCount === 1 ? '1 glyph' : `${glyphCount} glyphs`;
      found.push(`${await describeText(devtools, node, parent)}: ${glyphs} drawn in ${familyName}, not a font of the page`);
    }
  }
  return found;
}

/**
 * The families of the web fonts that didn't load, once the fonts are ready. A family declared only with `local()`
 * sources is a fallback, and may fail; one whose declaration isn't found counts as a web font.
 */
async function brokenWebFonts(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const faces = [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .filter((rule) => rule instanceof CSSFontFaceRule)
      .map(({ style }) => ({
        family: style.getPropertyValue('font-family').replace(/["']/g, ''),
        web: style.getPropertyValue('src').includes('url('),
      }));
    return [...document.fonts]
      .filter(({ status, family }) => {
        const declared = faces.filter((face) => face.family === family.replace(/["']/g, ''));
        return status === 'error' && (declared.length === 0 || declared.some((face) => face.web));
      })
      .map(({ family }) => family);
  });
}

function stopOn(url: string, problems: string[]): void {
  if (problems.length > 0) throw new Error(`${url} didn't render cleanly:\n  ${problems.join('\n  ')}`);
}

/**
 * Opens `url` once its scripts have run (the email address is decoded) and its fonts are ready. Throws when a request
 * failed or a web font of the page didn't load, and otherwise when any text is drawn in a font that isn't the page's.
 */
export async function openToRender(page: Page, url: string): Promise<void> {
  const problems: string[] = [];
  page.on('requestfailed', (request) => problems.push(`${request.url()} failed: ${request.failure()?.errorText}`));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.url()} answered ${response.status()}`);
  });
  const response = await page.goto(url, { waitUntil: 'networkidle' });
  if (!response?.ok()) throw new Error(`${url} answered ${response?.status() ?? 'nothing'}`);
  for (const family of await brokenWebFonts(page)) problems.push(`the font ${family} didn't load`);
  stopOn(url, problems);
  stopOn(url, await drawnInOtherFonts(page));
}

import type { Page } from '@playwright/test';

/**
 * The web fonts a page declares, each as "Karla 600", and whether the page asks for its file before the first paint. The
 * name is the one Astro was given: it calls the family "<name>-<hash>".
 */
export async function webFontsOf(page: Page): Promise<{ face: string; preloaded: boolean }[]> {
  const fonts = await page.evaluate(() => {
    const preloads = [...document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="font"]')].map(
      (link) => new URL(link.href).pathname,
    );
    return [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .filter((rule) => rule instanceof CSSFontFaceRule)
      .map(({ style }) => ({ style, src: style.getPropertyValue('src') }))
      .filter(({ src }) => src.includes('url('))
      .map(({ style, src }) => {
        const family = style.getPropertyValue('font-family').replace(/["']/g, '').replace(/-[0-9a-f]{8,}$/, '');
        const face = `${family} ${style.getPropertyValue('font-weight')}`;
        return { face, preloaded: preloads.some((file) => src.includes(file)) };
      });
  });
  return fonts.sort((one, two) => one.face.localeCompare(two.face));
}

/** The names of the fonts that draw the text in the elements `selector` finds, each once. */
export async function fontsDrawing(page: Page, selector: string): Promise<string[]> {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('DOM.enable');
  await devtools.send('CSS.enable');
  const { root } = await devtools.send('DOM.getDocument');
  const { nodeIds } = await devtools.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
  const names = new Set<string>();
  for (const nodeId of nodeIds) {
    const { fonts } = await devtools.send('CSS.getPlatformFontsForNode', { nodeId });
    for (const { familyName, isCustomFont } of fonts) names.add(isCustomFont ? familyName : `${familyName}, not the page's`);
  }
  return [...names].sort();
}

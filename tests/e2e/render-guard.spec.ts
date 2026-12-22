import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { openToRender } from '../../scripts/render-guard';

// The guard `pnpm assets` opens each page through, run on small pages of its own. No server has them: each test answers
// its page's requests itself, with a font the site loads, so a character outside the latin subset is a missing glyph.
const PAGE = 'http://guard.test/';

interface SmallPage {
  body: string;
  css?: string;
  /** The font the fallback face asks the machine for: Arial as Astro writes it, which Windows has and Linux may not. */
  fallback?: string;
  /** Runs before the web font is sent. */
  beforeFont?: () => Promise<unknown>;
  /** What is sent in the web font's place. */
  brokenFont?: string;
}

/** One of the site's fonts, as the dev server sends it. */
async function siteFont(request: APIRequestContext): Promise<Buffer> {
  const html = await (await request.get('/cv')).text();
  const href = /<link rel="preload" href="([^"]+)" as="font"/.exec(html)?.[1];
  expect(href, 'a font /cv preloads').toBeTruthy();
  return (await request.get(href!)).body();
}

/** Answers `page`'s requests with a small page set in the web font "Site", with a fallback face beside it. */
async function serve(page: Page, request: APIRequestContext, small: SmallPage): Promise<void> {
  const font = small.brokenFont ?? (await siteFont(request));
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Small page</title><style>
    @font-face { font-family: "Site"; src: url("/site.woff2") format("woff2"); font-display: swap; }
    @font-face { font-family: "Site fallback"; src: local("${small.fallback ?? 'Arial'}"); size-adjust: 101%; }
    body { font-family: "Site", "Site fallback", sans-serif; }
    ${small.css ?? ''}
  </style></head><body>${small.body}</body></html>`;
  await page.route('**/*', async (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== new URL(PAGE).origin) return route.abort();
    if (pathname === '/') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    if (pathname !== '/site.woff2') return route.fulfill({ status: 404, body: '' });
    await small.beforeFont?.();
    return route.fulfill({ contentType: 'font/woff2', body: font });
  });
}

test.describe('the render guard', () => {
  test('passes a page whose fallback face was tried, failed, and drew nothing', async ({ page, request }) => {
    // The web font comes only once the browser has laid the page out without it and found the fallback missing.
    const beforeFont = () => page.waitForFunction(() => [...document.fonts].some((face) => face.status === 'error'));
    await serve(page, request, { body: '<p>Frontend Tech Lead</p>', fallback: 'No Such Font', beforeFont });
    await openToRender(page, PAGE);
  });

  test('leaves the page in the media it was opened in', async ({ page, request }) => {
    await serve(page, request, { body: '<p>Frontend Tech Lead</p>' });
    await page.emulateMedia({ media: 'print' });
    await openToRender(page, PAGE);
    expect(await page.evaluate(() => matchMedia('print').matches)).toBe(true);
  });

  test('stops on a character the fonts lack, naming the font and the text', async ({ page, request }) => {
    await serve(page, request, { body: '<p>All drawn.</p><p>Developer <b>to → Lead</b></p>' });
    const opened = openToRender(page, PAGE);
    await expect(opened).rejects.toThrow(/"to → Lead": 1 glyph drawn in \S/);
    await expect(opened).rejects.not.toThrow(/All drawn/);
  });

  test('stops on a character the fonts lack in text a style sheet adds', async ({ page, request }) => {
    await serve(page, request, { body: '<ul><li>Email</li></ul>', css: 'li::before { content: "→ "; }' });
    await expect(openToRender(page, PAGE)).rejects.toThrow(/li::before "→ ": 1 glyph drawn in \S/);
  });

  test("stops on a web font that arrives but doesn't load", async ({ page, request }) => {
    await serve(page, request, { body: '<p>Frontend Tech Lead</p>', brokenFont: 'not a font' });
    await expect(openToRender(page, PAGE)).rejects.toThrow("the font Site didn't load");
  });

  test('stops on a request that fails, answered or not', async ({ page, request }) => {
    const elsewhere = 'http://elsewhere.test/pixel.png';
    await serve(page, request, { body: `<p>Photo</p><img src="/photo.png" alt=""><img src="${elsewhere}" alt="">` });
    const opened = openToRender(page, PAGE);
    await expect(opened).rejects.toThrow(`${PAGE}photo.png answered 404`);
    await expect(opened).rejects.toThrow(`${elsewhere} failed: `);
  });
});

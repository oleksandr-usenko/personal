/**
 * Renders the files the site serves but can't build itself (site spec §6, §10): the CV PDFs in `CV_PDFS`
 * (`cv-pdfs.ts`), each printed from its page, and the social images in `SOCIAL_IMAGES` (`social-images.ts`), each a
 * screenshot of its page with the card's text kept inside the PNG (`png-text.ts`).
 * Run after `pnpm build`: `pnpm assets [--out <dir>]`, `public` by default.
 * The built site is served to the browser from disk through request interception, so no server process runs.
 * A failed request, a web font that doesn't load or text drawn in another font stops the render (`render-guard.ts`).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { CV_PDFS } from './cv-pdfs';
import { withPngText } from './png-text';
import { openToRender } from './render-guard';
import { SOCIAL_IMAGES } from './social-images';
import { requireBuild, staticFileFor } from './static-files';

const ORIGIN = 'http://assets.local';

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
};

function outDir(): string {
  const at = process.argv.indexOf('--out');
  if (at < 0) return resolve('public');
  const dir = process.argv[at + 1];
  if (!dir) {
    console.error('--out needs a directory.');
    process.exit(1);
  }
  return resolve(dir);
}

/** Serves the built site to this page from disk, and refuses anything outside it. */
async function serveBuild(page: Page): Promise<void> {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    const file = staticFileFor(url.pathname);
    if (!file) return route.fulfill({ status: 404, body: `Not in the build: ${url.pathname}` });
    return route.fulfill({
      status: 200,
      contentType: CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
      body: readFileSync(file),
    });
  });
}

async function main(): Promise<void> {
  requireBuild();
  const out = outDir();
  mkdirSync(out, { recursive: true });

  const browser = await chromium.launch();
  try {
    for (const { page, file } of CV_PDFS) {
      const cvPage = await browser.newPage();
      await serveBuild(cvPage);
      await cvPage.emulateMedia({ media: 'print' });
      await openToRender(cvPage, `${ORIGIN}${page}`);
      const pdf = join(out, file);
      await cvPage.pdf({ path: pdf, format: 'A4', preferCSSPageSize: true, printBackground: true, tagged: true });
      console.log(`Wrote ${pdf}`);
    }

    for (const { page, file } of SOCIAL_IMAGES) {
      const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
      await serveBuild(ogPage);
      await openToRender(ogPage, `${ORIGIN}${page}`);
      const png = join(out, file);
      mkdirSync(dirname(png), { recursive: true });
      // The card's text goes into the PNG, so og-image.test.ts can tell a stale image from the current data.
      const text = (await ogPage.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').trim();
      writeFileSync(png, withPngText(await ogPage.screenshot({ type: 'png' }), 'Description', text));
      console.log(`Wrote ${png}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

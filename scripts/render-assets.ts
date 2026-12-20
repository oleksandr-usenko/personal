/**
 * Renders the files the site serves but can't build itself (site spec §6, §10): the CV PDF, printed from /cv, and the
 * social images in `SOCIAL_IMAGES` (`social-images.ts`), each a screenshot of its page with the card's text kept inside
 * the PNG (`png-text.ts`).
 * Run after `pnpm build`: `pnpm assets [--out <dir>]`, `public` by default.
 * The built site is served to the browser from disk through request interception, so no server process runs.
 * Any request that fails, and any font that doesn't load, stops the render: a CV in a fallback font must never ship.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { withPngText } from './png-text';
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

/**
 * Serves the built site to this page from disk, and refuses anything outside it. Returns the list of requests that
 * failed, which `open` turns into an error.
 */
async function serveBuild(page: Page): Promise<string[]> {
  const problems: string[] = [];
  page.on('requestfailed', (request) => problems.push(`${request.url()} failed: ${request.failure()?.errorText}`));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    const file = staticFileFor(url.pathname);
    if (!file) {
      problems.push(`${url.pathname} is not in the build`);
      return route.fulfill({ status: 404, body: `Not in the build: ${url.pathname}` });
    }
    return route.fulfill({
      status: 200,
      contentType: CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
      body: readFileSync(file),
    });
  });
  return problems;
}

/**
 * Opens a page once its scripts have run (the email address is decoded) and its fonts have loaded, and throws if any
 * request failed or any font face couldn't load.
 */
async function open(page: Page, path: string, problems: string[]): Promise<void> {
  const response = await page.goto(`${ORIGIN}${path}`, { waitUntil: 'networkidle' });
  if (!response?.ok()) throw new Error(`${path} answered ${response?.status() ?? 'nothing'}`);
  const brokenFonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === 'error').map((font) => font.family);
  });
  for (const family of brokenFonts) problems.push(`the font ${family} didn't load`);
  if (problems.length > 0) throw new Error(`${path} didn't render cleanly:\n  ${problems.join('\n  ')}`);
}

async function main(): Promise<void> {
  requireBuild();
  const out = outDir();
  mkdirSync(out, { recursive: true });

  const browser = await chromium.launch();
  try {
    const cvPage = await browser.newPage();
    const cvProblems = await serveBuild(cvPage);
    await cvPage.emulateMedia({ media: 'print' });
    await open(cvPage, '/cv', cvProblems);
    const pdf = join(out, 'oleksandr-usenko-cv.pdf');
    await cvPage.pdf({ path: pdf, format: 'A4', preferCSSPageSize: true, printBackground: true, tagged: true });
    console.log(`Wrote ${pdf}`);

    for (const { page, file } of SOCIAL_IMAGES) {
      const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
      const ogProblems = await serveBuild(ogPage);
      await open(ogPage, page, ogProblems);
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

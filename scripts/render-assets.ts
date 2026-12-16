/**
 * Renders the files the site serves but can't build itself (site spec §6, §9): the CV PDF, printed from /cv, and the
 * social image, a screenshot of /og/home. Run after `pnpm build`: `pnpm assets [--out <dir>]`, `public` by default.
 * The built site is served to the browser from disk through request interception, so no server process runs.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';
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

/** Opens a page once its scripts have run (the email address is decoded) and its fonts have loaded. */
async function open(page: Page, path: string): Promise<void> {
  const response = await page.goto(`${ORIGIN}${path}`, { waitUntil: 'networkidle' });
  if (!response?.ok()) throw new Error(`${path} answered ${response?.status() ?? 'nothing'}`);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

async function main(): Promise<void> {
  requireBuild();
  const out = outDir();
  mkdirSync(join(out, 'og'), { recursive: true });

  const browser = await chromium.launch();
  try {
    const cvPage = await browser.newPage();
    await serveBuild(cvPage);
    await cvPage.emulateMedia({ media: 'print' });
    await open(cvPage, '/cv');
    const pdf = join(out, 'oleksandr-usenko-cv.pdf');
    await cvPage.pdf({ path: pdf, format: 'A4', preferCSSPageSize: true, printBackground: true, tagged: true });
    console.log(`Wrote ${pdf}`);

    const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await serveBuild(ogPage);
    await open(ogPage, '/og/home');
    const png = join(out, 'og', 'home.png');
    await ogPage.screenshot({ path: png, type: 'png' });
    console.log(`Wrote ${png}`);
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

/**
 * Proves the committed generated files still match the site (site spec §6, §10): the CV PDF has the same text and
 * page count as one rendered from the current build, and the social image carries the same card text. Text is
 * compared without whitespace (`pdf-text.ts`), because lines can wrap differently on another operating system.
 * CI runs `pnpm build && pnpm assets --out .tmp/assets && pnpm check:assets`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { extractText, getDocumentProxy } from 'unpdf';
import { comparableText } from './pdf-text';
import { pngText } from './png-text';

const FRESH = '.tmp/assets';
const PDF = 'oleksandr-usenko-cv.pdf';
const PNG = 'og/home.png';

async function pdfSummary(path: string): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(readFileSync(path)));
  return `${pdf.numPages} pages: ${comparableText((await extractText(pdf, { mergePages: true })).text)}`;
}

function pngSummary(path: string): string {
  return comparableText(pngText(readFileSync(path), 'Description') ?? '');
}

async function main(): Promise<void> {
  const stale: string[] = [];
  for (const [name, summary] of [
    [PDF, pdfSummary],
    [PNG, pngSummary],
  ] as const) {
    if (!existsSync(`${FRESH}/${name}`)) {
      console.error(`${FRESH}/${name} does not exist: run pnpm build && pnpm assets --out ${FRESH} first.`);
      process.exit(1);
    }
    const committed = `public/${name}`;
    if (!existsSync(committed) || (await summary(committed)) !== (await summary(`${FRESH}/${name}`))) stale.push(committed);
  }
  if (stale.length > 0) {
    for (const file of stale) console.error(`${file} is out of date: run pnpm build && pnpm assets, then commit it`);
    process.exit(1);
  }
  console.log(`public/${PDF} and public/${PNG} match the current site.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

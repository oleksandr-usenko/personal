/**
 * Proves the committed CV PDF still matches /cv (site spec §6): its text equals that of a PDF rendered from the
 * current build. CI runs `pnpm build && pnpm assets --out .tmp/assets && pnpm check:pdf`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { extractText, getDocumentProxy } from 'unpdf';

const COMMITTED = 'public/oleksandr-usenko-cv.pdf';
const FRESH = '.tmp/assets/oleksandr-usenko-cv.pdf';
const OUT_OF_DATE = `${COMMITTED} is out of date: run pnpm build && pnpm assets, then commit it`;

async function textOf(path: string): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(readFileSync(path)));
  return (await extractText(pdf, { mergePages: true })).text.replace(/\s+/g, ' ').trim();
}

async function main(): Promise<void> {
  if (!existsSync(FRESH)) {
    console.error(`${FRESH} does not exist: run pnpm build && pnpm assets --out .tmp/assets first.`);
    process.exit(1);
  }
  if (!existsSync(COMMITTED) || (await textOf(COMMITTED)) !== (await textOf(FRESH))) {
    console.error(OUT_OF_DATE);
    process.exit(1);
  }
  console.log(`${COMMITTED} matches the current /cv.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

import { existsSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

/** Where `pnpm build` leaves the static site (the Vercel adapter's output). */
export const STATIC_DIR = resolve('.vercel/output/static');

/**
 * The built file a URL path is served from, the way Vercel resolves it: the file itself, then `{path}.html`, then
 * `{path}/index.html`. Undefined when there is none, or when the path would leave STATIC_DIR.
 */
export function staticFileFor(pathname: string): string | undefined {
  const path = decodeURIComponent(pathname);
  const candidates = [join(STATIC_DIR, path), join(STATIC_DIR, `${path}.html`), join(STATIC_DIR, path, 'index.html')];
  return candidates.find(
    (file) => (file === STATIC_DIR || file.startsWith(STATIC_DIR + sep)) && existsSync(file) && statSync(file).isFile(),
  );
}

/** Stops the script with a message when there is no build to read. */
export function requireBuild(): void {
  if (!existsSync(STATIC_DIR)) {
    console.error(`${STATIC_DIR} does not exist: run pnpm build first.`);
    process.exit(1);
  }
}

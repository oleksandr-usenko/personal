import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

/** The files Vite, and so astro:env, reads for a production build, each overriding the one before. */
const BUILD_ENV_FILES = ['.env', '.env.local', '.env.production', '.env.production.local'];

/**
 * The settings a production build sees: the `.env` files astro:env reads for a production build, in Vite's order,
 * then the exported variables, which win. Unlike Vite it expands no `${VAR}` and reads no other `--mode`'s files.
 * Build time only (`astro.config.ts`): it reads files, so runtime code never imports it.
 */
export function buildEnv(root: string, exported: Record<string, string | undefined>): Record<string, string | undefined> {
  const fromFiles: Record<string, string | undefined> = {};
  for (const name of BUILD_ENV_FILES) {
    const path = join(root, name);
    if (existsSync(path)) Object.assign(fromFiles, parseEnv(readFileSync(path, 'utf8')));
  }
  return { ...fromFiles, ...exported };
}

/**
 * Why a production build must stop, or undefined when it may go on. A dry run answers every visitor "Message sent"
 * and sends nothing, so it is for local work, tests and previews only. `astro.config.ts` calls this with
 * `buildEnv`, the build's environment and `.env` files; Vercel sets VERCEL_ENV to "production" for the live site.
 */
export function productionSettingsError(env: Record<string, string | undefined>): string | undefined {
  const dryRun = ['true', '1'].includes((env.CONTACT_DRY_RUN ?? '').trim().toLowerCase());
  if (env.VERCEL_ENV === 'production' && dryRun) {
    return 'CONTACT_DRY_RUN is on in a production build: every contact message would be dropped. Turn it off in Vercel and in any .env file.';
  }
  return undefined;
}

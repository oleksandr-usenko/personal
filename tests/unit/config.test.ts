import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import astroConfig from '../../astro.config';
import playwrightConfig from '../../playwright.config';
import { buildEnv, productionSettingsError } from '../../src/lib/contact/settings';

describe('the settings a build sees', () => {
  const dirs: string[] = [];
  const projectWith = (files: Record<string, string>) => {
    const dir = mkdtempSync(join(tmpdir(), 'build-env-'));
    dirs.push(dir);
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    return dir;
  };
  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  it('include a dry run set only in .env, as astro:env reads it', () => {
    // A local `vercel build --prod` reads .env too: with the guard blind to it, production would drop every message.
    const root = projectWith({ '.env': 'VERCEL_ENV=production\nCONTACT_DRY_RUN=true\n' });
    expect(productionSettingsError(buildEnv(root, {}))).toMatch(/CONTACT_DRY_RUN/);
  });

  it('read the production files after .env, and let an exported variable win', () => {
    const root = projectWith({
      '.env': 'CONTACT_DRY_RUN=false\n',
      '.env.production.local': 'CONTACT_DRY_RUN=true\n',
    });
    expect(buildEnv(root, { VERCEL_ENV: 'production' }).CONTACT_DRY_RUN).toBe('true');
    expect(buildEnv(root, { CONTACT_DRY_RUN: 'false' }).CONTACT_DRY_RUN).toBe('false');
  });

  it('are just the exported variables when there is no .env', () => {
    expect(buildEnv(projectWith({}), { VERCEL_ENV: 'preview' })).toEqual({ VERCEL_ENV: 'preview' });
  });
});

describe('the build settings', () => {
  it('refuse to build when a secret is missing', () => {
    // Without this, astro:env checks only the public settings at build, and a missing MAILGUN_API_KEY
    // surfaces as an empty 500 on every contact post.
    expect(astroConfig.env?.validateSecrets).toBe(true);
  });

  it('refuse a dry run in a production build', () => {
    expect(productionSettingsError({ VERCEL_ENV: 'production', CONTACT_DRY_RUN: 'true' })).toMatch(/CONTACT_DRY_RUN/);
    expect(productionSettingsError({ VERCEL_ENV: 'production', CONTACT_DRY_RUN: '1' })).toMatch(/CONTACT_DRY_RUN/);
  });

  it('allow a dry run outside production, and production without one', () => {
    expect(productionSettingsError({ VERCEL_ENV: 'preview', CONTACT_DRY_RUN: 'true' })).toBeUndefined();
    expect(productionSettingsError({ CONTACT_DRY_RUN: 'true' })).toBeUndefined();
    expect(productionSettingsError({ VERCEL_ENV: 'production', CONTACT_DRY_RUN: 'false' })).toBeUndefined();
    expect(productionSettingsError({ VERCEL_ENV: 'production' })).toBeUndefined();
  });
});

describe('the end-to-end setup', () => {
  it('never reuses a server already on its port', () => {
    // A reused server may run another checkout's code, without E2E_ENV: its results would be about the wrong tree.
    const servers = [playwrightConfig.webServer].flat();
    expect(servers).toEqual([expect.objectContaining({ reuseExistingServer: false })]);
  });
});

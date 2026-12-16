import { describe, expect, it } from 'vitest';
import astroConfig from '../../astro.config';
import playwrightConfig from '../../playwright.config';
import { productionSettingsError } from '../../src/lib/contact/settings';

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

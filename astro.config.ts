import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { defineConfig, envField, fontProviders } from 'astro/config';
import vercel from '@astrojs/vercel';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './src/lib/site';
import { buildEnv, productionSettingsError } from './src/lib/contact/settings';

const settingsError = productionSettingsError(buildEnv(fileURLToPath(new URL('.', import.meta.url)), process.env));
if (settingsError) throw new Error(settingsError);

/** The character sheet's hydration, `client:afterpaint`: see src/lib/fantasy/after-paint.ts. */
const afterPaint: AstroIntegration = {
  name: 'after-paint',
  hooks: {
    'astro:config:setup': ({ addClientDirective }) => {
      addClientDirective({ name: 'afterpaint', entrypoint: new URL('./src/lib/fantasy/after-paint.ts', import.meta.url) });
    },
  },
};

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'never',
  adapter: vercel(),
  integrations: [
    react(),
    afterPaint,
    sitemap({
      filter: (page) => !page.includes('/og/') && !page.includes('/contact/') && !page.includes('/fantasy'),
    }),
  ],
  devToolbar: { enabled: false },
  env: {
    // Without it only the public settings are checked at build, and a missing key fails every contact post.
    validateSecrets: true,
    schema: {
      MAILGUN_API_KEY: envField.string({ context: 'server', access: 'secret' }),
      MAILGUN_DOMAIN: envField.string({ context: 'server', access: 'public' }),
      MAILGUN_REGION: envField.enum({ context: 'server', access: 'public', values: ['eu', 'us'], default: 'eu' }),
      CONTACT_TO_EMAIL: envField.string({ context: 'server', access: 'public' }),
      CONTACT_FROM_EMAIL: envField.string({ context: 'server', access: 'public' }),
      CONTACT_DRY_RUN: envField.boolean({ context: 'server', access: 'public', default: false }),
      CONTACT_RATE_LIMIT: envField.number({ context: 'server', access: 'public', default: 5 }),
    },
  },
  fonts: [
    {
      name: 'Cormorant Garamond',
      cssVariable: '--font-display',
      provider: fontProviders.fontsource(),
      weights: [600],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['serif'],
    },
    {
      name: 'Karla',
      cssVariable: '--font-body',
      provider: fontProviders.fontsource(),
      weights: [400, 500, 600],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    {
      name: 'Cinzel',
      cssVariable: '--font-fantasy',
      provider: fontProviders.fontsource(),
      weights: [600],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['serif'],
    },
    {
      name: 'Hanken Grotesk',
      cssVariable: '--font-cv',
      provider: fontProviders.fontsource(),
      weights: [400, 500, 700, 800],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
  ],
});

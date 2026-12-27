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
  // The home pages hold these two scripts back until their first paint (LateScripts.astro, ADR 3). Astro would write them
  // into the page, being small: they would wait in the template all the same, but weigh in the HTML, which has to fit a
  // first response. `undefined` leaves every other file to Vite's own limit.
  vite: { build: { assetsInlineLimit: (file: string) => (/(?:ContactScript|HomeScripts)\.astro/.test(file) ? false : undefined) } },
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
    // A trimmed copy of Fontsource's latin file, 19 552 bytes for 23 396, so that `/` stays inside its LCP budget when
    // Lighthouse takes its larger graph (ADR 3; `pnpm check:build` keeps the size). The characters, shapes and spacing
    // are the same. It lacks the glyph names and five features nothing set in this font turns on: fractions, numerators,
    // denominators, tabular and lining figures. A style that needs one needs the file made again with it, from the woff2
    // fontProviders.fontsource() downloads (latin, 600), with fonttools 4.65.0 and brotli 1.2.1. That woff2's SHA-256 is
    // ae062b6d5ae308e7edf61b28b07b9984bbb6e961b1f34d9b2c2f4389c33f21ea.
    //   pyftsubset SOURCE --unicodes='*' --layout-features='kern,mark,mkmk,liga,calt,ccmp,locl' --no-glyph-names \
    //     --notdef-outline --name-IDs='*' --flavor=woff2 --output-file=cormorant-garamond-latin-600.woff2
    {
      name: 'Cormorant Garamond',
      cssVariable: '--font-display',
      provider: fontProviders.local(),
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/cormorant-garamond-latin-600.woff2'],
            weight: 600,
            style: 'normal',
            // The latin range, as the Fonts API writes it for the other families (`display-font.test.ts`).
            unicodeRange: [
              'U+0000-00FF', 'U+0131', 'U+0152-0153', 'U+02BB-02BC', 'U+02C6', 'U+02DA', 'U+02DC', 'U+0304', 'U+0308',
              'U+0329', 'U+2000-206F', 'U+20AC', 'U+2122', 'U+2191', 'U+2193', 'U+2212', 'U+2215', 'U+FEFF', 'U+FFFD',
            ],
          },
        ],
      },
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

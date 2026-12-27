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
    // The Ukrainian pages' own fonts (translations spec §7): one file a face, with both alphabets and only the characters
    // those pages can need, so that no page in another language loads a different file. They stay below the families
    // above. Astro measures a name's fallback font once, by the first family of that name, and preloads a file that two
    // families name for the first of them only.
    // Each is cut with the tools the display font above names, from the FONT its own note describes:
    //   pyftsubset FONT --unicodes=CHARACTERS --layout-features='kern,mark,mkmk,liga,calt,ccmp,locl' --no-glyph-names \
    //     --notdef-outline --no-hinting --name-IDs='*' --flavor=woff2 --output-file=FILE
    // with these CHARACTERS. The four letters that Russian has and Ukrainian hasn't are there so that a name or a message
    // typed with them into the form is drawn in the page's font.
    //   20-7E,A0,A9,AB,B0,B7,BB,D7,E1,E7,E9,ED,F1,F3,FA,FC,2BC,401,404,406,407,410-44F,451,454,456,457,490,491,2013,2014,
    //   2018,2019,201C-201E,2022,2026,20AC,2116,2212
    //
    // Cormorant Garamond with its Cyrillic letters. The source is the variable font, version 4.001, in Google Fonts'
    // repository (github.com/google/fonts, ofl/cormorantgaramond/CormorantGaramond[wght].ttf), SHA-256
    // b20b7d9626dd956b2c5e558692ad328b1f19e3275e2782db4fa07670d83f35e0. FONT is that at weight 600:
    //   fonttools varLib.instancer SOURCE wght=600 --update-name-table --no-recalc-timestamp --output=FONT
    {
      name: 'Cormorant Garamond',
      cssVariable: '--font-display-uk',
      provider: fontProviders.local(),
      options: {
        variants: [{ src: ['./src/assets/fonts/cormorant-garamond-uk-600.woff2'], weight: 600, style: 'normal' }],
      },
      fallbacks: ['serif'],
    },
    // Karla has no Cyrillic letters. The sources are Fixel Text 1.000, the files of July 2023 in github.com/MacPaw/Fixel,
    // fonts/ttf, with these SHA-256:
    //   Regular   71151f5381f85c9af6bce53e3e532f26bba3c93ad6cb4de518c419cd15290ba2
    //   Medium    59b359d48b73c38233c10abc8d70b4dfed88a539d06facaccdf2d4d79a619ddd
    //   SemiBold  26ba2f02b2242d458847934e0ebeaa5c213fc1dfd575c95bef3f3ffec148978f
    // FONT is the source with four things changed. It lacks the no-break space and the letter apostrophe, U+02BC: they get
    // the space's shape and that of "’". Its ligatures draw a few words as a trident or a logo, and "->" and its like as
    // arrows, in place of what a visitor types into the form: those go, and the ones that join letters stay ("fi", "її").
    // It says nothing of its license, which asks that each copy does. And its line becomes one in which the capitals stand
    // where Karla's do. This writes it, in Python:
    //   import sys; from fontTools.ttLib import TTFont
    //   font = TTFont(sys.argv[1], recalcTimestamp=False); h, o = font['hhea'], font['OS/2']
    //   for table in font['cmap'].tables:
    //       if table.isUnicode(): table.cmap.update({0xA0: 'space', 0x2BC: 'quoteright'})
    //   signs = {'uni2646', 'uniE01A', 'arrowleft', 'arrowup', 'arrowright', 'arrowdown'}  # the trident, the logo, arrows
    //   for lookup in font['GSUB'].table.LookupList.Lookup:
    //       for part in lookup.SubTable if lookup.LookupType == 4 else []:
    //           kept = {first: [one for one in all if one.LigGlyph not in signs] for first, all in part.ligatures.items()}
    //           part.ligatures = {first: ligatures for first, ligatures in kept.items() if ligatures}
    //   notes = {
    //       0: 'Copyright (c) 2023 MacPaw Way Ltd., (https://macpaw.com)',
    //       13: 'This Font Software is licensed under the SIL Open Font License, Version 1.1. '
    //           'This license is available with a FAQ at: https://openfontlicense.org',
    //       14: 'https://openfontlicense.org',
    //   }
    //   for number, text in notes.items(): font['name'].setName(text, number, 3, 1, 0x409)
    //   h.ascent = o.sTypoAscender = o.usWinAscent = 913
    //   h.descent = o.sTypoDescender = -177
    //   o.usWinDescent = 177
    //   h.lineGap = o.sTypoLineGap = 0
    //   font.save(sys.argv[2])
    {
      name: 'Fixel Text',
      cssVariable: '--font-body-uk',
      provider: fontProviders.local(),
      options: {
        variants: [
          { src: ['./src/assets/fonts/fixel-text-uk-400.woff2'], weight: 400, style: 'normal' },
          { src: ['./src/assets/fonts/fixel-text-uk-500.woff2'], weight: 500, style: 'normal' },
          { src: ['./src/assets/fonts/fixel-text-uk-600.woff2'], weight: 600, style: 'normal' },
        ],
      },
      fallbacks: ['sans-serif'],
    },
    // The mode switch's two words, "Formal" and "Fantasy", on a page whose body font isn't Karla: they look there as they
    // do on the sheet (bar.css). It holds their ten letters and the space, because the whole file, 13 432 bytes, took such
    // a page over its LCP budget. FONT is the woff2 that fontProviders.fontsource() downloads (latin, 600), SHA-256
    // 2ca9205edf2d9bf34e433d00c966ee63b07c965c01290271df8fc1180d1dd99b, and --text='Formal Fantasy' stands for --unicodes.
    // There is no --no-hinting here: without the font's short hint program, a Linux that hints fonts in full makes the "o"
    // a pixel wider than in the whole Karla, and the switch would move between the modes.
    {
      name: 'Karla',
      cssVariable: '--font-switch',
      provider: fontProviders.local(),
      options: { variants: [{ src: ['./src/assets/fonts/karla-switch-600.woff2'], weight: 600, style: 'normal' }] },
      fallbacks: ['sans-serif'],
    },
  ],
});

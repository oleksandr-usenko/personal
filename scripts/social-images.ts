/**
 * The social images (site spec §10, translations spec §8: one for each home page, one for `/fantasy`): each page that
 * exists only to be screenshotted, and the file under `public/` its screenshot goes to. `render-assets.ts` renders each
 * with its card's text inside the PNG, and `check-assets-current.ts` compares each. A module of its own: importing
 * `render-assets.ts` would run it.
 */
import { LOCALE_INFO, LOCALES } from '../src/lib/locales';

export const SOCIAL_IMAGES: readonly { page: string; file: string }[] = [
  ...LOCALES.map((locale) => ({ page: LOCALE_INFO[locale].ogPage, file: LOCALE_INFO[locale].ogImage.slice(1) })),
  { page: '/og/fantasy', file: 'og/fantasy.png' },
];

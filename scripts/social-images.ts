/**
 * The social images (site spec §10: one for `/`, one for `/fantasy`): each page that exists only to be screenshotted,
 * and the file under `public/` its screenshot goes to. `render-assets.ts` renders each with its card's text inside the
 * PNG, and `check-assets-current.ts` compares each. A module of its own: importing `render-assets.ts` would run it.
 */
export const SOCIAL_IMAGES: readonly { page: string; file: string }[] = [
  { page: '/og/home', file: 'og/home.png' },
  { page: '/og/fantasy', file: 'og/fantasy.png' },
];

// The character sheet's icons: the site's own painted pictures, each rendered from a 3D model built for it (site spec
// §7.5). Each is one file, `src/assets/fantasy/icons/<id>.webp`, so a new picture replaces it with no other change. A gear
// icon's backdrop glows in its item's rarity color, which is in the file: fantasy-data.test.ts pins the two together.

export const ICONS = [
  'headset',
  'locket',
  'pager',
  'chair',
  'hoodie',
  'wrist-rest',
  'mouse',
  'belt',
  'sweatpants',
  'slippers',
  'wedding-ring',
  'vite-band',
  'duck',
  'glasses',
  'keyboard',
  'tome',
  'espresso',
  'tower',
  'notebook',
  'console',
  // Orpheus, a figurine until there is a photo of the real cat.
  'cat',
  // The mounts tab's centrepiece, between the mounts and the pets: decoration only.
  'horseshoe',
] as const;

export type IconId = (typeof ICONS)[number];

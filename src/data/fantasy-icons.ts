// The character sheet's icons: game-icons.net's, CC BY 3.0, vendored unmodified into src/assets/fantasy/icons/ from one
// commit of their repository (site spec §7.5). The license asks for credit per author, so every icon names its author's
// folder, and every author is here with the name and address the repository's license.txt gives.

export const ICON_SOURCE = {
  repo: 'https://github.com/game-icons/icons',
  commit: '82d948812bfe3f269ef8f731dcdb07b08160edc4',
  site: 'https://game-icons.net',
  license: { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
} as const;

/** Each author, keyed by their folder in the repository, in the order the credits list them. */
export const ICON_AUTHORS = {
  lorc: { name: 'Lorc', url: 'http://lorcblog.blogspot.com' },
  delapouite: { name: 'Delapouite', url: 'http://delapouite.com' },
  lucasms: { name: 'Lucas' },
  skoll: { name: 'Skoll' },
  'caro-asercion': { name: 'Caro Asercion' },
} as const;

export type IconAuthor = keyof typeof ICON_AUTHORS;

/** Every icon the sheet uses, as `<author>/<name>`: the file's path in the repository, without `.svg`. */
export const ICONS = [
  'delapouite/headphones',
  'delapouite/heart-necklace',
  'delapouite/walkie-talkie',
  'delapouite/office-chair',
  'delapouite/hoodie',
  'delapouite/bracer',
  'delapouite/mouse',
  'lucasms/belt',
  'lorc/trousers',
  'caro-asercion/bunny-slippers',
  'delapouite/ring',
  'delapouite/power-ring',
  'delapouite/plastic-duck',
  'lorc/spectacles',
  'delapouite/keyboard',
  'delapouite/spell-book',
  'lorc/coffee-mug',
  'skoll/pc',
  'delapouite/laptop',
  'delapouite/game-console',
  // Orpheus, his cat, until he sends a photo.
  'lorc/cat',
  // The mounts tab's centrepiece, between the mounts and the pets: decoration only.
  'delapouite/horse-head',
] as const satisfies readonly `${IconAuthor}/${string}`[];

export type IconRef = (typeof ICONS)[number];

import type { IconId } from '../../data/fantasy-icons';
import { RARITY_LABELS, SLOTS, type Fantasy, type Rarity } from '../../data/fantasy-schema';
import type { Cv } from '../../data/schema';
import { factYear } from './facts';

/** An icon's or a portrait's image as the page's image pipeline made it: its 1x address and its `srcset`. */
export interface Picture {
  src: string;
  srcset: string;
}

/** One item as the island shows it. It is the island's prop, so it holds only plain values: no CV object, no markup. */
export interface SheetItem {
  id: string;
  name: string;
  tone: Rarity | 'plain';
  /** The rarity in words. */
  toneLabel?: string;
  /** The slot's label, as the sheet shows it. */
  slot: string;
  type?: string;
  itemLevel?: number;
  equip: string[];
  flavor?: string;
  /** A real object's make and model, a machine's specs, or what a pet is. Shown as it is, without a label. */
  real?: string;
  /** The painted icon (site spec §7.5). An item has an icon or a portrait; gear and mounts always an icon. */
  icon?: Picture;
  portrait?: Picture;
  /** Shown in a portrait ring, as a companion pet is (site spec §7.4). */
  ring?: true;
  /** Where it stands from 900 px: the left or the right column beside the sheet's middle, or the doll's weapons' row. */
  area: 'left' | 'right' | 'weapons';
}

/** The pictures a page made of the icons' files. */
type IconPictures = Partial<Record<IconId, Picture>>;

/** The picture of an item's icon; an icon without one throws, naming the item. */
function pictureOf(item: string, icon: IconId, icons: IconPictures): Picture {
  const picture = icons[icon];
  if (picture === undefined) throw new Error(`The item "${item}" names the icon "${icon}", which has no picture`);
  return picture;
}

/**
 * The gear, in `SLOTS` order, each with its icon's picture from `icons`. The item level is derived, never written: the
 * year of the first fact the first Equip line cites (site spec §7.3), so an item without Equip lines has none.
 */
export function gearItems(cv: Cv, fantasy: Fantasy, icons: IconPictures): SheetItem[] {
  return SLOTS.flatMap((slot) =>
    fantasy.gear
      .filter((item) => item.slot === slot.id)
      .map((item) => {
        const firstFact = item.equip[0]?.cites[0];
        const itemLevel = firstFact === undefined ? undefined : factYear(cv, firstFact);
        return {
          id: item.slot,
          name: item.name,
          tone: item.rarity,
          toneLabel: RARITY_LABELS[item.rarity],
          slot: slot.label,
          type: item.type,
          ...(itemLevel === undefined ? {} : { itemLevel }),
          equip: item.equip.map((line) => line.text),
          flavor: item.flavor,
          ...(item.real === undefined ? {} : { real: item.real }),
          icon: pictureOf(item.name, item.icon, icons),
          area: slot.area,
        };
      }),
  );
}

/**
 * His mounts and pets, in the data's order, as items of a sheet: plain, with no rarity, item level or Equip line, since
 * they are his things and state no CV fact. The mounts stand in the left column, the pets in the right. Every pet sits
 * in a portrait ring, with its portrait from `portraits` (keyed by file name) when it names one, and any other entry has
 * its icon's picture from `icons`; one naming a picture that isn't there throws, naming the entry.
 */
export function mountItems(fantasy: Fantasy, portraits: Record<string, Picture>, icons: IconPictures): SheetItem[] {
  return fantasy.mounts.map((entry) => {
    const portrait = entry.portrait === undefined ? undefined : portraits[entry.portrait];
    if (entry.portrait !== undefined && portrait === undefined) {
      throw new Error(`The pet "${entry.id}" names the portrait "${entry.portrait}", which has no file`);
    }
    return {
      id: entry.id,
      name: entry.name,
      tone: 'plain',
      slot: entry.kind === 'pet' ? 'Companion pet' : 'Mount',
      equip: [],
      flavor: entry.flavor,
      real: entry.real,
      ...(entry.icon === undefined ? {} : { icon: pictureOf(entry.id, entry.icon, icons) }),
      ...(portrait === undefined ? {} : { portrait }),
      ...(entry.kind === 'pet' ? { ring: true as const } : {}),
      area: entry.kind === 'pet' ? 'right' : 'left',
    };
  });
}

/** The guild tag for his availability status: `<Looking for Guild>` while he is available now. */
export function guildTag(cv: Cv, fantasy: Fantasy): string {
  return fantasy.header.guildTags[cv.identity.availability.status];
}

/** The class line, then his realm: the city and timezone of the CV data. */
export function classLine(cv: Cv, fantasy: Fantasy): string {
  const { city, timezone } = cv.identity.location;
  return `${fantasy.header.classLine} Realm: ${city} (${timezone})`;
}

/** A language as reputation: its standing, its rank out of `STANDING_RANKS`, and its real level. */
export interface Reputation {
  language: string;
  level: string;
  standing: string;
  rank: number;
}

/** His languages as reputation (site spec §7.4), in the CV data's order. The page shows each level beside its standing. */
export function reputation(cv: Cv, fantasy: Fantasy): Reputation[] {
  return cv.languages.map(({ name, level }) => {
    const standing = fantasy.standings[level];
    // `fantasy.ts` refuses this on import; a copy of the data can still get here.
    if (standing === undefined) throw new Error(`No standing for the level "${level}" of ${name}`);
    return { language: name, level, standing: standing.name, rank: standing.rank };
  });
}

import { RARITY_LABELS, SLOTS, type Fantasy, type Rarity } from '../../data/fantasy-schema';
import type { Cv } from '../../data/schema';
import { factYear } from './facts';
import { iconId } from './icons';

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
  real?: string;
  /** The icon's symbol id in the page's sprite. */
  icon: string;
  area?: 'left' | 'right' | 'weapons';
}

/**
 * The gear, in `SLOTS` order. The item level is derived, never written: the year of the first fact the first Equip line
 * cites (site spec §7.3), so an item without Equip lines has none.
 */
export function gearItems(cv: Cv, fantasy: Fantasy): SheetItem[] {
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
          icon: iconId(item.icon),
          area: slot.area,
        };
      }),
  );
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

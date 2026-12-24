import { z } from 'astro/zod';
import { ICONS } from './fantasy-icons';
import { cvSchema, openToSchema } from './schema';

const text = z.string().min(1);

/** The paper doll's eighteen slots, in the sheet's order: eight down the left, eight down the right, then the weapons. */
export const SLOTS = [
  { id: 'head', label: 'Head', area: 'left' },
  { id: 'neck', label: 'Neck', area: 'left' },
  { id: 'shoulders', label: 'Shoulders', area: 'left' },
  { id: 'back', label: 'Back', area: 'left' },
  { id: 'chest', label: 'Chest', area: 'left' },
  { id: 'shirt', label: 'Shirt', area: 'left' },
  { id: 'tabard', label: 'Tabard', area: 'left' },
  { id: 'wrist', label: 'Wrist', area: 'left' },
  { id: 'hands', label: 'Hands', area: 'right' },
  { id: 'waist', label: 'Waist', area: 'right' },
  { id: 'legs', label: 'Legs', area: 'right' },
  { id: 'feet', label: 'Feet', area: 'right' },
  { id: 'ring-1', label: 'Ring', area: 'right' },
  { id: 'ring-2', label: 'Ring', area: 'right' },
  { id: 'trinket-1', label: 'Trinket', area: 'right' },
  { id: 'trinket-2', label: 'Trinket', area: 'right' },
  { id: 'main-hand', label: 'Main hand', area: 'weapons' },
  { id: 'off-hand', label: 'Off hand', area: 'weapons' },
] as const;

export type SlotId = (typeof SLOTS)[number]['id'];

const raritySchema = z.enum(['legendary', 'epic', 'rare', 'uncommon']);
export type Rarity = z.infer<typeof raritySchema>;

/** A rarity in words: the name's color never carries it alone (site spec §7.3). */
export const RARITY_LABELS: Record<Rarity, string> = {
  legendary: 'Legendary',
  epic: 'Epic',
  rare: 'Rare',
  uncommon: 'Uncommon',
};

/**
 * The CV entry a line of fantasy copy states, so the check can find it (site spec §7.3). A role's bullet is cited by
 * a phrase only that bullet contains (`has`): bullets have no ids, and an index would silently point at another bullet
 * when one is inserted.
 */
const factRefSchema = z.discriminatedUnion('in', [
  z.strictObject({ in: z.literal('role'), id: text, has: text }),
  z.strictObject({ in: z.literal('project'), id: text }),
  z.strictObject({ in: z.literal('skills'), label: text }),
  z.strictObject({ in: z.literal('summary') }),
]);
export type FactRef = z.infer<typeof factRefSchema>;

/**
 * What the gear adds to (site spec §7.3), in the Attributes panel's order: what Oleksandr does, then how. Every item
 * but the wedding ring adds to one of each.
 */
export const STATS = {
  main: ['Engineering', 'AI Workflow', 'Architecture', 'Leadership'],
  secondary: ['Quality', 'Performance', 'Focus', 'Multitasking'],
} as const;

const pointsSchema = z.number().int().positive();
const citesSchema = z.array(factRefSchema).min(1);

const iconSchema = z.enum(ICONS);

/** A reputation's ranks, from the lowest standing to Exalted: a standing's bar fills to its rank out of these. */
export const STANDING_RANKS = 8;

export const fantasySchema = z.strictObject({
  header: z.strictObject({
    // One tag per availability status, so a change of status stays one field of the CV data.
    guildTags: z.record(cvSchema.shape.identity.shape.availability.shape.status, text),
    classLine: text,
    // A buff carries no CV fact, so it cites nothing.
    buff: z.strictObject({ name: text, effect: text, icon: iconSchema }),
  }),
  // The Guild invite panel, the contact form in character (site spec §7.1, §8): its heading, one line under it, and a
  // call to action per kind of work the CV data says he is open to, each picking that topic in the form.
  invite: z.strictObject({ title: text, intro: text, calls: z.record(openToSchema, text) }),
  gear: z.array(
    z.strictObject({
      slot: z.enum(SLOTS.map((slot) => slot.id)),
      name: text,
      rarity: raritySchema,
      type: text,
      // "+42 Engineering", as on any game's gear: the number is the game's, never a claim. A stat cites the entries
      // that show it; Focus, the joke, cites nothing. The wedding ring adds to every stat instead, and has a passive.
      stats: z.union([
        z.strictObject({
          main: z.strictObject({ name: z.enum(STATS.main), value: pointsSchema, cites: citesSchema }),
          secondary: z.strictObject({
            name: z.enum(STATS.secondary),
            value: pointsSchema,
            cites: citesSchema.optional(),
          }),
        }),
        z.strictObject({ all: pointsSchema, passive: text }),
      ]),
      // What a trinket does when it is used, with its cooldown: a joke, as the flavor is, so it cites nothing.
      use: text.optional(),
      // One joke, never a fact, without the quotation marks the page adds.
      flavor: text,
      // The real object's make and model, only for one Oleksandr named: no label, no "his", nothing the type says.
      real: text.optional(),
      icon: iconSchema,
    }),
  ),
  // The CV's own numbers, under the stats' totals in the Attributes panel (site spec §7.1).
  attributes: z.array(z.strictObject({ label: text, value: text, cite: factRefSchema })),
  // A boss is a milestone of the CV data, keyed '<project id>/<milestone id>'. Its name is optional per milestone and
  // never adds a claim: a number in it must be a number of its project.
  bosses: z.array(z.strictObject({ milestone: z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/), name: text })),
  // Each states the entries it cites, its title and text alike, and no more.
  achievements: z.array(z.strictObject({ title: text, text, cites: citesSchema })),
  // A standing for each language level of the CV data, keyed by the level as the CV writes it.
  standings: z.record(text, z.strictObject({ name: text, rank: z.number().int().min(1).max(STANDING_RANKS) })),
  // His machines as mounts and his companion pets (site spec §7.4): his things, not CV facts, so they cite nothing.
  // `real` is a machine's specs, a mascot's product or what the pet is, and never says "his". A mount is drawn with an
  // icon, a pet with a portrait, a file in src/assets/fantasy/pets/, never both.
  mounts: z.array(
    z
      .strictObject({
        id: z.string().regex(/^[a-z0-9-]+$/),
        kind: z.enum(['mount', 'pet']),
        name: text,
        real: text,
        flavor: text,
        icon: iconSchema.optional(),
        portrait: z
          .string()
          .regex(/^[a-z0-9-]+\.(?:webp|png)$/)
          .optional(),
      })
      .refine(
        (entry) =>
          (entry.icon !== undefined) === (entry.kind === 'mount') &&
          (entry.portrait !== undefined) === (entry.kind === 'pet'),
        { message: 'A mount has an icon and no portrait, a pet a portrait and no icon' },
      ),
  ),
});

export type Fantasy = z.infer<typeof fantasySchema>;

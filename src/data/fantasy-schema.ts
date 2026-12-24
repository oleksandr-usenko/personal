import { z } from 'astro/zod';
import { ICONS } from './fantasy-icons';
import { cvSchema, openToSchema } from './schema';

const text = z.string().min(1);

/** The paper doll's sixteen slots, in the sheet's order: down the left, down the right, then the weapons. */
export const SLOTS = [
  { id: 'head', label: 'Head', area: 'left' },
  { id: 'neck', label: 'Neck', area: 'left' },
  { id: 'shoulders', label: 'Shoulders', area: 'left' },
  { id: 'back', label: 'Back', area: 'left' },
  { id: 'chest', label: 'Chest', area: 'left' },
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
  z.strictObject({ in: z.literal('headline') }),
  z.strictObject({ in: z.literal('availability') }),
]);
export type FactRef = z.infer<typeof factRefSchema>;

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
      // Each line without the "Equip: " the page adds, stating only what the entries it cites say.
      equip: z.array(z.strictObject({ text, cites: z.array(factRefSchema).min(1) })),
      // One joke, never a fact, without the quotation marks the page adds.
      flavor: text,
      // The real object's make and model, only for one Oleksandr named: no label, no "his", nothing the type says.
      real: text.optional(),
      icon: iconSchema,
    }),
  ),
  attributes: z.array(z.strictObject({ label: text, value: text, cite: factRefSchema })),
  // A boss is a milestone of the CV data, keyed '<project id>/<milestone id>'. Its name is optional per milestone and
  // never adds a claim: a number in it must be a number of its project.
  bosses: z.array(z.strictObject({ milestone: z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/), name: text })),
  // Each states the entries it cites, its title and text alike, and no more.
  achievements: z.array(z.strictObject({ title: text, text, cites: z.array(factRefSchema).min(1) })),
  // A standing for each language level of the CV data, keyed by the level as the CV writes it.
  standings: z.record(text, z.strictObject({ name: text, rank: z.number().int().min(1).max(STANDING_RANKS) })),
  // His machines as mounts and his companion pets (site spec §7.4): his things, not CV facts, so they cite nothing.
  // `real` is a machine's specs, a mascot's product or what the pet is, and never says "his". A mount is drawn with an
  // icon; a pet with a portrait, a file in src/assets/fantasy/pets/, or with an icon until there is one, never both.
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
          entry.kind === 'mount'
            ? entry.icon !== undefined && entry.portrait === undefined
            : (entry.icon === undefined) !== (entry.portrait === undefined),
        { message: 'A mount has an icon and no portrait; a pet has an icon or a portrait, not both' },
      ),
  ),
});

export type Fantasy = z.infer<typeof fantasySchema>;

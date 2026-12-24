import { describe, expect, it } from 'vitest';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import { ICONS } from '../../src/data/fantasy-icons';
import { fantasySchema, SLOTS, STATS } from '../../src/data/fantasy-schema';
import { classLine, gearItems, guildTag, mountItems, statTotals } from '../../src/lib/fantasy/sheet';
import { outsideLatin } from '../helpers/latin';
import { PHONE_PATTERN } from '../helpers/phone';

// The character sheet's own layer over the CV data (site spec §7.2, §7.3): names, rarities and the real things' makes
// and models are the spec's, approved by Oleksandr; the wording is checked here for what it may and may not claim.

const MINUS = '\u2212'; // U+2212, the minus sign

/** Wording that would claim an audience: Lessonberg and Apunterra are presented on what was built (site spec \u00a75). */
const TRACTION = /\busers?\b|used by|tutors use|customers?/i;

/** Stand-ins for the pictures a page makes of the icons' files. */
const pictures = Object.fromEntries(ICONS.map((id) => [id, { src: `/${id}.webp`, srcset: `/${id}.webp 44w` }]));

describe('the gear', () => {
  it('fills the eighteen slots, each once, in order', () => {
    expect(fantasy.gear.map((item) => item.slot)).toEqual(SLOTS.map((slot) => slot.id));
    expect(SLOTS).toHaveLength(18);
  });

  it('hangs as many items on the left as on the right', () => {
    const inArea = (area: string) => SLOTS.filter((slot) => slot.area === area).map((slot) => slot.id);
    expect(inArea('left')).toEqual(['head', 'neck', 'shoulders', 'back', 'chest', 'shirt', 'tabard', 'wrist']);
    expect(inArea('right')).toEqual(['hands', 'waist', 'legs', 'feet', 'ring-1', 'ring-2', 'trinket-1', 'trinket-2']);
    expect(inArea('weapons')).toEqual(['main-hand', 'off-hand']);
  });

  it('names and ranks the gear as the spec does', () => {
    expect(Object.fromEntries(fantasy.gear.map((item) => [item.slot, [item.name, item.rarity]]))).toEqual({
      head: ['Headset of Endless Standups', 'epic'],
      neck: ['Locket of Recorded Decisions', 'rare'],
      shoulders: ['Burden of the On-Call Pager', 'rare'],
      back: ['Throne of Lumbar Support', 'rare'],
      chest: ['Hoodie of Remote Work', 'uncommon'],
      shirt: ['Checkered Shirt of Design Patterns', 'rare'],
      tabard: ['Tabard of the Unclaimed Guild', 'uncommon'],
      wrist: ['Wrist Rest of Endurance', 'uncommon'],
      hands: ['Grip of the Upright Mouse', 'epic'],
      waist: ['Belt of Business Casual', 'uncommon'],
      legs: ['Sweatpants of the Daily Call', 'uncommon'],
      feet: ['Slippers of the Home Office', 'uncommon'],
      'ring-1': ['Soulbound Band', 'legendary'],
      'ring-2': ['Band of Vite', 'epic'],
      'trinket-1': ['Rubber Duck of Debugging', 'rare'],
      'trinket-2': ['Spectacles of the Long Session', 'epic'],
      'main-hand': ['Keyboard of Two Migrations', 'legendary'],
      'off-hand': ['Tome of Written Specs', 'legendary'],
    });
  });

  it('names the make and model of the gear that has one, and nothing the type already says', () => {
    const real = fantasy.gear.flatMap((item) => (item.real === undefined ? [] : [[item.slot, item.real]]));
    expect(Object.fromEntries(real)).toEqual({
      head: 'SteelSeries Arctis Nova Pro, mic built in',
      back: 'Hator Arc',
      hands: 'Logitech MX Vertical',
      'main-hand': 'SteelSeries Apex Pro',
    });
    const bySlot = (slot: string) => fantasy.gear.find((item) => item.slot === slot)!;
    expect(bySlot('ring-1').type).toBe('Wedding ring');
    expect(bySlot('ring-1').flavor).toBe('Soulbound. Unique-Equipped.');
    expect(bySlot('hands').flavor).toContain('DeathAdder V3 Pro');
  });

  /** The gear that adds to one main and one secondary stat: all of it but the wedding ring. */
  const statted = fantasy.gear.flatMap(({ slot, rarity, stats }) =>
    'all' in stats ? [] : [{ slot, rarity, main: stats.main, secondary: stats.secondary }],
  );

  it('allocates the points as the spec does', () => {
    expect(STATS).toEqual({
      main: ['Engineering', 'AI Workflow', 'Architecture', 'Leadership'],
      secondary: ['Quality', 'Performance', 'Focus', 'Multitasking'],
    });
    const lines = gearItems(cv, fantasy, pictures).map((item) => [item.id, item.stats]);
    expect(Object.fromEntries(lines)).toEqual({
      head: ['+27 Leadership', '+18 Focus'],
      neck: ['+23 Architecture', '+13 Quality'],
      shoulders: ['+18 Engineering', '+14 Quality'],
      back: ['+20 Leadership', '+14 Focus'],
      chest: ['+12 AI Workflow', '+10 Multitasking'],
      shirt: ['+19 Engineering', '+13 Quality'],
      tabard: ['+11 Leadership', '+10 Multitasking'],
      wrist: ['+11 Engineering', '+9 Quality'],
      hands: ['+29 Architecture', '+18 Focus'],
      waist: ['+10 Leadership', '+8 Focus'],
      legs: ['+11 AI Workflow', '+9 Multitasking'],
      feet: ['+12 Engineering', '+10 Multitasking'],
      'ring-1': ['+77 to all attributes', 'Passive: permanent positive morale'],
      'ring-2': ['+26 Architecture', '+20 Performance'],
      'trinket-1': [
        '+20 AI Workflow',
        '+15 Quality',
        'Use: turns your question into its own answer. (1 min cooldown)',
      ],
      'trinket-2': [
        '+28 Engineering',
        '+20 Performance',
        'Use: reveals hidden whitespace for 15 sec. (2 min cooldown)',
      ],
      'main-hand': ['+42 Engineering', '+24 Performance'],
      'off-hand': ['+42 AI Workflow', '+24 Quality'],
    });
  });

  it('gives only the trinkets an effect on use', () => {
    const usable = fantasy.gear.filter((item) => item.use !== undefined).map((item) => item.slot);
    expect(usable).toEqual(['trinket-1', 'trinket-2']);
  });

  it('gives only the wedding ring a bonus to every stat', () => {
    expect(fantasy.gear.filter((item) => 'all' in item.stats).map((item) => item.slot)).toEqual(['ring-1']);
  });

  it("adds the gear up to each stat's total, the ring's bonus to every one", () => {
    expect(statTotals(fantasy)).toEqual({
      main: [
        { name: 'Engineering', value: 207 },
        { name: 'AI Workflow', value: 162 },
        { name: 'Architecture', value: 155 },
        { name: 'Leadership', value: 145 },
      ],
      secondary: [
        { name: 'Quality', value: 165 },
        { name: 'Performance', value: 141 },
        { name: 'Focus', value: 135 },
        { name: 'Multitasking', value: 116 },
      ],
    });
  });

  it('cites the CV data for every stat but the joke', () => {
    // A main stat can't be without its cites: the schema refuses it.
    for (const { slot, secondary } of statted) {
      expect(secondary.cites === undefined, `${slot}: ${secondary.name}`).toBe(secondary.name === 'Focus');
    }
  });

  it('puts what he knows best on the legendary items', () => {
    // Oleksandr's rule (site spec §7.3): the rarer the item, the better he knows what it adds to.
    const legendary = statted.filter((item) => item.rarity === 'legendary').map((item) => item.main.name);
    expect(legendary.sort()).toEqual(['AI Workflow', 'Engineering']);
    const multitasking = statted.filter((item) => item.secondary.name === 'Multitasking').map((item) => item.rarity);
    expect(multitasking).toEqual(['uncommon', 'uncommon', 'uncommon', 'uncommon']);
  });

  it('gives a rarer item the higher stats', () => {
    for (const kind of ['main', 'secondary'] as const) {
      const ranked = ['uncommon', 'rare', 'epic', 'legendary'].map((rarity) =>
        statted.filter((item) => item.rarity === rarity).map((item) => item[kind].value),
      );
      for (const [index, values] of ranked.slice(1).entries()) {
        expect(Math.min(...values), kind).toBeGreaterThan(Math.max(...ranked[index]!));
      }
    }
    for (const { slot, main, secondary } of statted) expect(main.value, slot).toBeGreaterThan(secondary.value);
  });

  it('refuses a stat outside its list, or a main one without its fact', () => {
    const keyboard = statted.find((item) => item.slot === 'main-hand')!;
    const allowed = (stats: object) =>
      fantasySchema.safeParse({
        ...fantasy,
        gear: fantasy.gear.map((item) => (item.slot === 'main-hand' ? { ...item, stats } : item)),
      }).success;
    const { main, secondary } = keyboard;
    expect(allowed({ main, secondary })).toBe(true);
    expect(allowed({ main: { ...main, name: 'Focus' }, secondary })).toBe(false);
    expect(allowed({ main, secondary: { ...secondary, name: 'Stamina' } })).toBe(false);
    expect(allowed({ main: { name: main.name, value: main.value }, secondary })).toBe(false);
    expect(allowed({ main })).toBe(false);
  });

  it('shows an item level only for a dated fact', () => {
    expect(Object.fromEntries(gearItems(cv, fantasy, pictures).map((item) => [item.id, item.itemLevel]))).toEqual({
      head: 2018,
      neck: 2025,
      shoulders: 2025,
      back: 2018,
      chest: undefined,
      shirt: 2018,
      tabard: 2015,
      wrist: 2025,
      hands: 2018,
      waist: 2018,
      legs: undefined,
      feet: undefined,
      'ring-1': undefined,
      'ring-2': 2018,
      'trinket-1': 2025,
      'trinket-2': 2025,
      'main-hand': 2018,
      'off-hand': 2025,
    });
  });

  it('pins each gear picture to the rarity its backdrop was painted for', () => {
    // The glow is in the file: after changing a rarity, render the picture again, then change this list.
    expect(Object.fromEntries(fantasy.gear.map((item) => [item.icon, item.rarity]))).toEqual({
      headset: 'epic',
      locket: 'rare',
      pager: 'rare',
      chair: 'rare',
      hoodie: 'uncommon',
      shirt: 'rare',
      tabard: 'uncommon',
      'wrist-rest': 'uncommon',
      mouse: 'epic',
      belt: 'uncommon',
      sweatpants: 'uncommon',
      slippers: 'uncommon',
      'wedding-ring': 'legendary',
      'vite-band': 'epic',
      duck: 'rare',
      glasses: 'epic',
      keyboard: 'legendary',
      tome: 'legendary',
    });
  });

  it('words the tabard for every availability status', () => {
    // The guild tag follows the status, one field of the CV data: a tabard that said he is looking would have to follow it.
    const tabard = fantasy.gear.find((item) => item.slot === 'tabard')!;
    expect(`${tabard.name} ${tabard.flavor}`).not.toMatch(/\byour?\b|looking|recruit|hire|available/i);
  });

  it('refuses an item whose icon has no picture', () => {
    expect(() => gearItems(cv, fantasy, {})).toThrow(/Headset of Endless Standups.*headset/);
  });

  it('turns each item into plain values for the island', () => {
    const items = gearItems(cv, fantasy, pictures);
    expect(items.map((item) => item.id)).toEqual(SLOTS.map((slot) => slot.id));
    expect(JSON.parse(JSON.stringify(items))).toEqual(items);
    const keyboard = fantasy.gear.find((item) => item.slot === 'main-hand')!;
    expect(items.find((item) => item.id === 'main-hand')).toEqual({
      id: 'main-hand',
      name: 'Keyboard of Two Migrations',
      tone: 'legendary',
      toneLabel: 'Legendary',
      slot: 'Main hand',
      type: 'Keyboard',
      itemLevel: 2018,
      stats: ['+42 Engineering', '+24 Performance'],
      flavor: keyboard.flavor,
      real: 'SteelSeries Apex Pro',
      icon: pictures.keyboard,
      area: 'weapons',
    });
    expect(items.find((item) => item.id === 'ring-1')).not.toHaveProperty('itemLevel');
    expect(items.find((item) => item.id === 'neck')).not.toHaveProperty('real');
  });
});

describe('the attributes', () => {
  it('has the six attributes', () => {
    expect(fantasy.attributes.map((attribute) => [attribute.label, attribute.value])).toEqual([
      ['Experience', '10+ years'],
      ['Build time', `${MINUS}94%`],
      ['Initial JS chunk', `${MINUS}30%`],
      ['Largest party led', '8'],
      ['Screens built', 'about 50'],
      ['Client companies using Acteamo', 'about 100'],
    ]);
  });
});

describe('the raids', () => {
  it('names every boss of this plan', () => {
    // Written out, not read from the CV data: a milestone added later may come without a name.
    expect(fantasy.bosses.map((boss) => boss.milestone)).toEqual([
      'apunterra/web-portal',
      'apunterra/go-backend',
      'apunterra/mobile-app',
      'apunterra/public-launch',
      'lessonberg/app-and-api',
      'lessonberg/four-languages',
      'lessonberg/live',
      'acteamo/angularjs-to-vue-2',
      'acteamo/vue-2-to-vue-3',
      'acteamo/webpack-to-vite',
      'twind/module-adr',
      'twind/module',
      'twind/bundle-and-lcp',
    ]);
  });
});

describe('the achievements', () => {
  it('has the eight achievements', () => {
    expect(fantasy.achievements.map((achievement) => [achievement.title, achievement.cites])).toEqual([
      [`Build Time ${MINUS}94%`, [{ in: 'role', id: 'datacave', has: 'Cut build time by 94%' }]],
      ['Led a Party of 8', [{ in: 'role', id: 'cleveroad', has: 'Led a team of 8 engineers' }]],
      ['Two Migrations', [{ in: 'role', id: 'datacave', has: 'Led two frontend migrations' }]],
      ['Solo Clear', [{ in: 'role', id: 'ctaima', has: 'Built the Inspections and Incidents module on my own' }]],
      ['Lighter Pack', [{ in: 'role', id: 'ctaima', has: 'Cut the initial JS chunk' }]],
      [
        'Lone Shipwright',
        [
          { in: 'project', id: 'apunterra' },
          { in: 'project', id: 'lessonberg' },
        ],
      ],
      ['Keeper of Records', [{ in: 'role', id: 'ctaima', has: 'Authored the Architecture Decision Record' }]],
      [
        'From Recruit to Raid Leader',
        [{ in: 'role', id: 'computools', has: 'Progressed from Frontend Developer to Tech Lead' }],
      ],
    ]);
  });
});

describe('the reputation', () => {
  it('gives each level its standing', () => {
    expect(fantasy.standings).toEqual({
      Native: { name: 'Exalted', rank: 8 },
      C1: { name: 'Revered', rank: 7 },
      B1: { name: 'Honored', rank: 6 },
    });
  });
});

describe('the mounts and pets', () => {
  const entry = (id: string) => {
    const found = fantasy.mounts.find((candidate) => candidate.id === id);
    if (found === undefined) throw new Error(`no mount or pet "${id}"`);
    return found;
  };
  const without = (object: object, key: string) => Object.fromEntries(Object.entries(object).filter(([k]) => k !== key));

  it('has the three mounts and the three pets', () => {
    // Things, not CV facts: the spec's names, each with its specs, its product or what it is (site spec §7.4).
    expect(fantasy.mounts.map((mount) => [mount.id, [mount.kind, mount.name, mount.real]])).toEqual([
      [
        'tower',
        [
          'mount',
          'Armored Tower of 128 Gigabytes',
          'Desktop with a Core i9-12900K, an RTX 3080, 128 GB of RAM and six SSDs (7.75 TB in all) on an ASUS ROG Strix Z690-F, and a 34-inch Samsung ultrawide',
        ],
      ],
      ['notebook', ['mount', 'Obsidian Notebook of the Road', 'MacBook Pro M6 with 32 GB']],
      ['strider', ['mount', 'Couch Strider of Leisure', 'PS5 Pro on a Philips 55-inch OLED (55OLED854), for fun']],
      ['whiskerstein', ['pet', 'Professor Whiskerstein', "Lessonberg's mascot"]],
      ['slotly', ['pet', 'Slotly the Sloth', "Apunterra's mascot"]],
      ['orpheus', ['pet', 'Orpheus', 'A real cat']],
    ]);
  });

  it('draws the mounts with icons and the pets with portraits', () => {
    expect(Object.fromEntries(fantasy.mounts.map((mount) => [mount.id, mount.icon ?? mount.portrait]))).toEqual({
      tower: 'tower',
      notebook: 'notebook',
      strider: 'console',
      whiskerstein: 'whiskerstein.webp',
      slotly: 'slotly.png',
      orpheus: 'orpheus.webp',
    });
  });

  it('refuses a mount or a pet drawn the wrong way', () => {
    expect(fantasySchema.safeParse(fantasy).success).toBe(true);
    for (const mount of fantasy.mounts) {
      expect(fantasySchema.safeParse({ ...fantasy, mounts: [mount] }).success, mount.id).toBe(true);
    }
    const wrong = {
      'a mount with a portrait instead': { ...without(entry('tower'), 'icon'), portrait: 'slotly.png' },
      'a mount without an icon': without(entry('tower'), 'icon'),
      'a mount with an icon and a portrait': { ...entry('tower'), portrait: 'slotly.png' },
      'a pet with an icon and a portrait': { ...entry('whiskerstein'), icon: 'tower' },
      'a pet with an icon instead': { ...without(entry('orpheus'), 'portrait'), icon: 'tower' },
      'a pet without a portrait': without(entry('whiskerstein'), 'portrait'),
    };
    for (const [what, mount] of Object.entries(wrong)) {
      expect(fantasySchema.safeParse({ ...fantasy, mounts: [mount] }).success, what).toBe(false);
    }
  });

  it('gives each pet its portrait and each mount its icon', () => {
    const portraits = {
      'whiskerstein.webp': { src: '/w.webp', srcset: '/w.webp 64w' },
      'slotly.png': { src: '/s.webp', srcset: '/s.webp 64w' },
      'orpheus.webp': { src: '/o.webp', srcset: '/o.webp 64w' },
    };
    const items = mountItems(fantasy, portraits, pictures);
    expect(items).toHaveLength(6);
    expect(JSON.parse(JSON.stringify(items))).toEqual(items);
    for (const item of items) {
      expect(item, item.id).not.toHaveProperty('itemLevel');
      expect(item, item.id).not.toHaveProperty('toneLabel');
      expect(item.stats, item.id).toEqual([]);
      expect(item.tone, item.id).toBe('plain');
    }
    const byId = Object.fromEntries(items.map((item) => [item.id, item]));

    const files = { whiskerstein: 'whiskerstein.webp', slotly: 'slotly.png', orpheus: 'orpheus.webp' } as const;
    for (const [id, file] of Object.entries(files)) {
      expect(byId[id]?.slot, id).toBe('Companion pet');
      expect(byId[id]?.portrait, id).toEqual(portraits[file]);
      expect(byId[id], id).not.toHaveProperty('icon');
    }

    for (const [id, icon] of [['tower', 'tower'], ['notebook', 'notebook'], ['strider', 'console']] as const) {
      expect(byId[id]?.slot, id).toBe('Mount');
      expect(byId[id]?.icon, id).toEqual(pictures[icon]);
      expect(byId[id], id).not.toHaveProperty('portrait');
    }

    expect(() => mountItems(fantasy, {}, pictures)).toThrow(/whiskerstein/);
    expect(() => mountItems(fantasy, portraits, {})).toThrow(/tower/);
  });

  it('stands the mounts in the left column and the pets in the right', () => {
    const portraits = Object.fromEntries(
      fantasy.mounts.flatMap((mount) => (mount.portrait === undefined ? [] : [[mount.portrait, { src: '/p', srcset: '/p 64w' }]])),
    );
    expect(Object.fromEntries(mountItems(fantasy, portraits, pictures).map((item) => [item.id, item.area]))).toEqual({
      tower: 'left',
      notebook: 'left',
      strider: 'left',
      whiskerstein: 'right',
      slotly: 'right',
      orpheus: 'right',
    });
  });

  it('makes no traction claims for the mascots', () => {
    const pets = fantasy.mounts.filter((mount) => mount.kind === 'pet');
    expect(pets).toHaveLength(3);
    for (const pet of pets) {
      for (const text of [pet.name, pet.real, pet.flavor]) expect(text, pet.id).not.toMatch(TRACTION);
    }
  });
});

describe('the wording', () => {
  it('speaks in character without new claims', () => {
    const all = JSON.stringify(fantasy);
    expect(all).not.toMatch(PHONE_PATTERN);
    expect(all).not.toMatch(/armory|blizzard|warcraft/i);
    expect(outsideLatin(all)).toEqual([]);
  });

  it('never speaks of Oleksandr as "he", even in a line no page shows today', () => {
    const strings = (value: unknown): string[] => {
      if (typeof value === 'string') return [value];
      return value !== null && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
    };
    expect(strings(fantasy).length).toBeGreaterThan(200);
    expect(strings(fantasy).filter((text) => /\b(he|him|his|himself)\b|the real thing/i.test(text))).toEqual([]);
  });

  it('makes no traction claims for Lessonberg', () => {
    const citesLessonberg = (cites: { in: string; id?: string }[]) =>
      cites.some((cite) => cite.in === 'project' && cite.id === 'lessonberg');
    const entries = [
      ...fantasy.gear.filter(
        ({ stats }) => !('all' in stats) && citesLessonberg([...stats.main.cites, ...(stats.secondary.cites ?? [])]),
      ),
      ...fantasy.attributes.filter((attribute) => citesLessonberg([attribute.cite])),
      ...fantasy.achievements.filter((achievement) => citesLessonberg(achievement.cites)),
      ...fantasy.bosses.filter((boss) => boss.milestone.startsWith('lessonberg/')),
      ...fantasy.mounts.filter((mount) => mount.kind === 'pet'),
    ];
    // The achievement for the products built alone, the three bosses, and the three pets, two of them the products'
    // mascots.
    expect(entries).toHaveLength(7);
    for (const entry of entries) expect(JSON.stringify(entry)).not.toMatch(TRACTION);
  });

  it('puts the header in character', () => {
    expect(guildTag(cv, fantasy)).toBe('<Looking for Guild>');
    expect(classLine(cv, fantasy)).toBe('Max-level Frontend Engineer, Architect specialization. Realm: Valencia (CET)');
    const availability = { ...cv.identity.availability, status: 'open' as const };
    expect(guildTag({ ...cv, identity: { ...cv.identity, availability } }, fantasy)).toBe('<Open to Guild Invites>');
  });

  it('words the invitations as the spec does', () => {
    // Site spec §7.1, §8: each call to action names its topic in character, and the panel is the Guild invite.
    expect(fantasy.invite.title).toBe('Guild invite');
    expect(fantasy.invite.calls).toEqual({ 'full-time': 'Invite to guild', 'b2b-contract': 'Invite to group' });
  });
});

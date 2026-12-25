import { describe, expect, it } from 'vitest';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import { ICONS } from '../../src/data/fantasy-icons';
import { fantasySchema, SLOTS, STANDING_RANKS, STATS } from '../../src/data/fantasy-schema';
import type { Cv } from '../../src/data/schema';
import { gearItems, guildTag, inviteCall, mountItems, statTotals } from '../../src/lib/fantasy/sheet';
import { outsideLatin } from '../helpers/latin';
import { PHONE_PATTERN } from '../helpers/phone';

// The character sheet's own data (site spec §7): a game character's gear, statistics, achievements and reputation, which
// state nothing about Oleksandr. The copy is pinned here as the spec has it, and checked for what it may never say.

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
    const lines = gearItems(fantasy, pictures).map((item) => [item.id, item.stats]);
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

  it('gives the legendary items Engineering and AI Workflow, and only uncommon ones Multitasking', () => {
    // The allocation Oleksandr asked for (site spec §7.3).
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

  it('refuses a stat outside its list, or one that cites the CV data', () => {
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
    expect(allowed({ main: { ...main, cites: [{ in: 'summary' }] }, secondary })).toBe(false);
    expect(allowed({ main })).toBe(false);
  });

  it('gives every item a level, higher on a rarer one', () => {
    const items = gearItems(fantasy, pictures);
    expect(Object.fromEntries(items.map((item) => [item.id, item.itemLevel]))).toEqual({
      head: 466,
      neck: 450,
      shoulders: 437,
      back: 443,
      chest: 416,
      shirt: 440,
      tabard: 413,
      wrist: 413,
      hands: 473,
      waist: 410,
      legs: 413,
      feet: 416,
      'ring-1': 777,
      'ring-2': 463,
      'trinket-1': 443,
      'trinket-2': 470,
      'main-hand': 496,
      'off-hand': 496,
    });

    const levels = (rarity: string) => items.filter((item) => item.tone === rarity).map((item) => item.itemLevel!);
    const ranked = ['uncommon', 'rare', 'epic', 'legendary'].map(levels);
    for (const [index, values] of ranked.slice(1).entries()) {
      expect(Math.min(...values)).toBeGreaterThan(Math.max(...ranked[index]!));
    }

    // Within a rarity, more of the main stat never comes with a lower level.
    const level = Object.fromEntries(items.map((item) => [item.id, item.itemLevel!]));
    for (const item of statted) {
      for (const other of statted.filter(({ rarity, main }) => rarity === item.rarity && main.value > item.main.value)) {
        expect(level[other.slot], `${other.slot} beside ${item.slot}`).toBeGreaterThanOrEqual(level[item.slot]!);
      }
    }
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
    expect(() => gearItems(fantasy, {})).toThrow(/Headset of Endless Standups.*headset/);
  });

  it('turns each item into plain values for the island', () => {
    const items = gearItems(fantasy, pictures);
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
      itemLevel: 496,
      stats: ['+42 Engineering', '+24 Performance'],
      flavor: keyboard.flavor,
      real: 'SteelSeries Apex Pro',
      icon: pictures.keyboard,
      area: 'weapons',
    });
    expect(items.find((item) => item.id === 'neck')).not.toHaveProperty('real');
  });
});

describe('the statistics', () => {
  it('counts what nobody should quote', () => {
    expect(fantasy.statistics.map(({ label, value }) => [label, value])).toEqual([
      ['Bugs slain', '9,001'],
      ['Bugs summoned', '9,002'],
      ['Friday deploys', 'Never again'],
      ['Meetings survived', 'Barely'],
      ['Browser tabs open', 'Lost count'],
    ]);
  });
});

describe('the raids', () => {
  it('names every boss of this plan', () => {
    // Written out, not read from the CV data: a milestone added later may come without a name. A name plays on its
    // milestone's label, which stands beside it, so after a change of the label read the two together.
    expect(fantasy.bosses.map((boss) => [boss.milestone, boss.name])).toEqual([
      ['apunterra/web-portal', 'The Booking Portal Warden'],
      ['apunterra/go-backend', 'The Gopher in the Deep'],
      ['apunterra/mobile-app', 'The Pocket Wyrm'],
      ['apunterra/public-launch', 'The Herald of Launch Day'],
      ['lessonberg/app-and-api', 'The Elephant in the Vault'],
      ['lessonberg/four-languages', 'The Four-Tongued Polyglot'],
      ['lessonberg/live', 'The Keeper of the Open Gate'],
      ['acteamo/angularjs-to-vue-2', 'The Revenant of AngularJS'],
      ['acteamo/vue-2-to-vue-3', 'The Vue Shapeshifter'],
      ['acteamo/webpack-to-vite', 'The Webpack Behemoth'],
      ['twind/module-adr', 'The Archivist of Decisions'],
      ['twind/module', 'The Inquisitor of Incidents'],
      ['twind/bundle-and-lcp', 'The Bloated Chunk'],
    ]);
  });
});

describe('the achievements', () => {
  it('has the ten achievements', () => {
    expect(fantasy.achievements.map(({ title, text }) => [title, text])).toEqual([
      ['It Works on My Machine', 'Ship the machine.'],
      ['Purr Review', 'Get a commit approved by a cat.'],
      ['Haste Capped', 'Finish a build before the coffee is poured.'],
      ['Party of One', 'Hold a daily standup alone. Run over time.'],
      ['Archaeologist', 'Blame a line of code. Find your own name.'],
      ['Migratory Season', 'Migrate to the new version. Hear about the next one on the way back.'],
      ['Friday Night Raid', 'Deploy on a Friday, and live to tell.'],
      ['Dead Center', 'Center a div on the first try. Screenshot required.'],
      ['Silent Reader', 'Read the documentation before asking. Tell no one.'],
      ['Keeper of Tabs', 'Close the browser. Mourn 42 open tabs.'],
    ]);
  });
});

describe('the reputation', () => {
  it('has a faction for every rank, from the highest down', () => {
    expect(fantasy.reputation.map(({ faction, standing, rank, note }) => [faction, standing, rank, note])).toEqual([
      ['Coffee', 'Exalted', 8, 'the feeling is mutual'],
      ['The TypeScript Compiler', 'Revered', 7, 'annoyingly, it is usually right'],
      ['Stack Overflow', 'Honored', 6, 'closed as a duplicate'],
      ['Orpheus the Cat', 'Friendly', 5, 'while the bowl is full'],
      ['The Sun of Valencia', 'Neutral', 4, 'seen through a window'],
      ['Legacy Code', 'Unfriendly', 3, 'it was here first'],
      ['Merge Conflicts', 'Hostile', 2, 'both sides were right'],
      ['Internet Explorer', 'Hated', 1, 'at war since version 6'],
    ]);
    expect(fantasy.reputation).toHaveLength(STANDING_RANKS);
  });
});

describe('the schema', () => {
  it('refuses what once cited the CV data, and a gear item without a level', () => {
    const accepts = (data: object) => fantasySchema.safeParse(data).success;
    expect(accepts(fantasy)).toBe(true);
    expect(accepts({ ...fantasy, attributes: [] })).toBe(false);
    expect(accepts({ ...fantasy, standings: {} })).toBe(false);
    const [first, ...rest] = fantasy.gear;
    const { itemLevel, ...unlevelled } = first!;
    expect(accepts({ ...fantasy, gear: [{ ...unlevelled, itemLevel }, ...rest] })).toBe(true);
    expect(accepts({ ...fantasy, gear: [unlevelled, ...rest] })).toBe(false);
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
    // The spec's names, each with its specs in short, its product or what it is (site spec §7.4).
    expect(fantasy.mounts.map((mount) => [mount.id, [mount.kind, mount.name, mount.real]])).toEqual([
      [
        'tower',
        [
          'mount',
          'Armored Tower of 128 Gigabytes',
          'Core i9-12900K, RTX 3080, 128 GB of RAM',
        ],
      ],
      ['notebook', ['mount', 'Obsidian Notebook of the Road', 'MacBook Pro M6, 32 GB']],
      ['strider', ['mount', 'Couch Strider of Leisure', 'PS5 Pro on a 55-inch OLED']],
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
});

describe('the wording', () => {
  const strings = (value: unknown): string[] => {
    if (typeof value === 'string') return [value];
    return value !== null && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
  };

  it('speaks in character without new claims', () => {
    const all = JSON.stringify(fantasy);
    expect(all).not.toMatch(PHONE_PATTERN);
    expect(all).not.toMatch(/armory|blizzard|warcraft/i);
    expect(outsideLatin(all)).toEqual([]);
  });

  it('never speaks of Oleksandr as "he", even in a line no page shows today', () => {
    expect(strings(fantasy).length).toBeGreaterThan(200);
    expect(strings(fantasy).filter((text) => /\b(he|him|his|himself)\b|the real thing/i.test(text))).toEqual([]);
  });

  it('makes no traction claims, for the products or for anything else', () => {
    // The lines nearest to such a claim are among them: the two products' bosses, and the pets, two of them mascots.
    const bosses = fantasy.bosses.filter(({ milestone }) => /^(apunterra|lessonberg)\//.test(milestone));
    const pets = fantasy.mounts.filter((mount) => mount.kind === 'pet');
    expect([bosses.length, pets.length]).toEqual([7, 3]);
    expect(strings(fantasy).filter((text) => TRACTION.test(text))).toEqual([]);
  });

  it('puts the header in character', () => {
    expect(guildTag(cv, fantasy)).toBe('<Looking for Guild>');
    expect(fantasy.header.classLine).toBe('Level 99 Keyboard Warrior, Refactoring specialization. Realm: Localhost');
    const availability = { ...cv.identity.availability, status: 'open' as const };
    expect(guildTag({ ...cv, identity: { ...cv.identity, availability } }, fantasy)).toBe('<Open to Guild Invites>');
  });

  it('words the one invitation', () => {
    // Site spec §7.1, §8: one call to action, whatever the topic, and the panel is the Guild invite.
    expect(fantasy.invite.title).toBe('Guild invite');
    expect(fantasy.invite).toHaveProperty('call', 'Invite to guild');
    expect(fantasy.invite).not.toHaveProperty('calls');
    expect(strings(fantasy).filter((text) => /invite to group/i.test(text))).toEqual([]);
  });

  it('offers the invitation unless not looking', () => {
    // The guild tag then reads "<Not Recruiting>", which a button asking for an invite would contradict.
    const callFor = (status: Cv['identity']['availability']['status']) => {
      const availability = { ...cv.identity.availability, status };
      return inviteCall({ ...cv, identity: { ...cv.identity, availability } }, fantasy);
    };
    expect(callFor('available-now')).toBe('Invite to guild');
    expect(callFor('open')).toBe('Invite to guild');
    expect(callFor('not-looking')).toBeUndefined();
  });
});

import { citationProblems } from '../lib/fantasy/facts';
import { cv } from './cv';
import { fantasySchema, type Fantasy } from './fantasy-schema';

/**
 * The character sheet's own layer over the CV data (site spec §4, §7): names, rarities, flavor, makes and models,
 * icons, and stats, attributes, boss names and achievements that restate CV facts in character. The facts stay in
 * `cv.ts`: every stat but the joke, every attribute and every achievement cites the entry it states, and a boss names
 * its milestone. Every number in them must be a number of that entry, written the same way, except a stat's, which is
 * the game's. Flavor, makes and models, the buff, the wedding ring's bonus, the Guild invite's wording and the mounts
 * and pets carry no CV fact and cite nothing. No line speaks of Oleksandr as "he". Item levels, the stats' totals,
 * raids and their progress are derived, never written here.
 */
export const fantasy: Fantasy = fantasySchema.parse({
  header: {
    guildTags: {
      'available-now': '<Looking for Guild>',
      open: '<Open to Guild Invites>',
      'not-looking': '<Not Recruiting>',
    },
    classLine: 'Max-level Frontend Engineer, Architect specialization.',
    buff: { name: 'Flask of Espresso', effect: 'focus +20% for 1 hour', icon: 'espresso' },
  },

  invite: {
    title: 'Guild invite',
    intro: 'Recruiting for your guild, or forming a group? Tell me about the role or the contract.',
    calls: { 'full-time': 'Invite to guild', 'b2b-contract': 'Invite to group' },
  },

  // One main and one secondary stat an item (`STATS`), as on any game's gear, with more points on a rarer item. The
  // rarer the item, the better Oleksandr knows what it adds to: the legendary ones carry Engineering and AI Workflow,
  // and Multitasking is on uncommon ones only.
  gear: [
    {
      slot: 'head',
      name: 'Headset of Endless Standups',
      rarity: 'epic',
      type: 'Headset',
      stats: {
        main: {
          name: 'Leadership',
          value: 27,
          cites: [
            { in: 'role', id: 'cleveroad', has: 'Managed collaboration across frontend, backend and product teams' },
          ],
        },
        secondary: { name: 'Focus', value: 18 },
      },
      flavor: 'Fifteen minutes, they said.',
      real: 'SteelSeries Arctis Nova Pro, mic built in',
      icon: 'headset',
    },
    {
      slot: 'neck',
      name: 'Locket of Recorded Decisions',
      rarity: 'rare',
      type: 'Locket',
      stats: {
        main: {
          name: 'Architecture',
          value: 23,
          cites: [{ in: 'role', id: 'ctaima', has: 'Authored the Architecture Decision Record' }],
        },
        secondary: {
          name: 'Quality',
          value: 13,
          cites: [{ in: 'role', id: 'ctaima', has: 'Authored the Architecture Decision Record' }],
        },
      },
      flavor: 'Opened whenever someone asks why it was built this way.',
      icon: 'locket',
    },
    {
      slot: 'shoulders',
      name: 'Burden of the On-Call Pager',
      rarity: 'rare',
      type: 'Pager',
      stats: {
        main: {
          name: 'Engineering',
          value: 18,
          cites: [{ in: 'role', id: 'ctaima', has: 'PagerDuty on-call rotation' }],
        },
        secondary: {
          name: 'Quality',
          value: 14,
          cites: [{ in: 'role', id: 'ctaima', has: 'PagerDuty on-call rotation' }],
        },
      },
      flavor: 'Silent all week, until Saturday night.',
      icon: 'pager',
    },
    {
      slot: 'back',
      name: 'Throne of Lumbar Support',
      rarity: 'rare',
      type: 'Chair',
      stats: {
        main: {
          name: 'Leadership',
          value: 20,
          cites: [{ in: 'role', id: 'cleveroad', has: 'Led a team of 8 engineers' }],
        },
        secondary: { name: 'Focus', value: 14 },
      },
      flavor: 'Deadlines come and go. The posture holds.',
      real: 'Hator Arc',
      icon: 'chair',
    },
    {
      slot: 'chest',
      name: 'Hoodie of Remote Work',
      rarity: 'uncommon',
      type: 'Hoodie',
      stats: {
        main: { name: 'AI Workflow', value: 12, cites: [{ in: 'project', id: 'apunterra' }] },
        secondary: { name: 'Multitasking', value: 10, cites: [{ in: 'project', id: 'apunterra' }] },
      },
      flavor: 'The commute is a hallway, so the hood is purely ceremonial.',
      icon: 'hoodie',
    },
    {
      slot: 'shirt',
      name: 'Checkered Shirt of Design Patterns',
      rarity: 'rare',
      type: 'Shirt',
      stats: {
        main: {
          name: 'Engineering',
          value: 19,
          cites: [{ in: 'role', id: 'datacave', has: 'Built most of the frontend from scratch' }],
        },
        secondary: {
          name: 'Quality',
          value: 13,
          cites: [{ in: 'role', id: 'datacave', has: 'Mentored a junior developer' }],
        },
      },
      flavor: 'A pattern for every problem, and not a problem for every pattern.',
      icon: 'shirt',
    },
    {
      // Its name and flavor hold for every availability status, so a change of status leaves them alone.
      slot: 'tabard',
      name: 'Tabard of the Unclaimed Guild',
      rarity: 'uncommon',
      type: 'Tabard',
      stats: {
        main: {
          name: 'Leadership',
          value: 11,
          cites: [{ in: 'role', id: 'computools', has: 'Led a team of 5 frontend engineers' }],
        },
        secondary: { name: 'Multitasking', value: 10, cites: [{ in: 'project', id: 'apunterra' }] },
      },
      flavor: 'The front is blank, right where a logo would fit.',
      icon: 'tabard',
    },
    {
      slot: 'wrist',
      name: 'Wrist Rest of Endurance',
      rarity: 'uncommon',
      type: 'Wrist rest',
      stats: {
        main: {
          name: 'Engineering',
          value: 11,
          cites: [{ in: 'role', id: 'ctaima', has: 'WCAG accessibility standards' }],
        },
        secondary: {
          name: 'Quality',
          value: 9,
          cites: [{ in: 'role', id: 'ctaima', has: 'WCAG accessibility standards' }],
        },
      },
      flavor: 'Rests nothing, endures everything.',
      icon: 'wrist-rest',
    },
    {
      slot: 'hands',
      name: 'Grip of the Upright Mouse',
      rarity: 'epic',
      type: 'Mouse',
      stats: {
        main: {
          name: 'Architecture',
          value: 29,
          cites: [{ in: 'role', id: 'datacave', has: 'Owned frontend architecture' }],
        },
        secondary: { name: 'Focus', value: 18 },
      },
      flavor: 'Ergonomic by day. On raid nights, a Razer DeathAdder V3 Pro takes its place.',
      real: 'Logitech MX Vertical',
      icon: 'mouse',
    },
    {
      slot: 'waist',
      name: 'Belt of Business Casual',
      rarity: 'uncommon',
      type: 'Belt',
      stats: {
        main: {
          name: 'Leadership',
          value: 10,
          cites: [{ in: 'role', id: 'datacave', has: 'Mentored a junior developer' }],
        },
        secondary: { name: 'Focus', value: 8 },
      },
      flavor: 'Business above the desk, casual below it.',
      icon: 'belt',
    },
    {
      slot: 'legs',
      name: 'Sweatpants of the Daily Call',
      rarity: 'uncommon',
      type: 'Sweatpants',
      stats: {
        main: { name: 'AI Workflow', value: 11, cites: [{ in: 'project', id: 'apunterra' }] },
        secondary: { name: 'Multitasking', value: 9, cites: [{ in: 'project', id: 'apunterra' }] },
      },
      flavor: 'Never once seen on camera, which is the whole point.',
      icon: 'sweatpants',
    },
    {
      slot: 'feet',
      name: 'Slippers of the Home Office',
      rarity: 'uncommon',
      type: 'Slippers',
      stats: {
        main: { name: 'Engineering', value: 12, cites: [{ in: 'project', id: 'apunterra' }] },
        secondary: { name: 'Multitasking', value: 10, cites: [{ in: 'project', id: 'apunterra' }] },
      },
      flavor: 'The bunny ears are not up for code review.',
      icon: 'slippers',
    },
    {
      slot: 'ring-1',
      name: 'Soulbound Band',
      rarity: 'legendary',
      type: 'Wedding ring',
      stats: { all: 77, passive: 'permanent positive morale' },
      flavor: 'Soulbound. Unique-Equipped.',
      icon: 'wedding-ring',
    },
    {
      slot: 'ring-2',
      name: 'Band of Vite',
      rarity: 'epic',
      type: 'Ring',
      stats: {
        main: { name: 'Architecture', value: 26, cites: [{ in: 'project', id: 'acteamo' }] },
        secondary: { name: 'Performance', value: 20, cites: [{ in: 'project', id: 'acteamo' }] },
      },
      flavor: 'Vite is French for quick. The ring took it personally.',
      icon: 'vite-band',
    },
    {
      slot: 'trinket-1',
      name: 'Rubber Duck of Debugging',
      rarity: 'rare',
      type: 'Duck',
      stats: {
        main: {
          name: 'AI Workflow',
          value: 20,
          cites: [{ in: 'role', id: 'ctaima', has: 'Applied spec-driven development' }],
        },
        secondary: {
          name: 'Quality',
          value: 15,
          cites: [{ in: 'role', id: 'ctaima', has: 'Conducted code reviews' }, { in: 'skills', label: 'Testing' }],
        },
      },
      use: 'turns your question into its own answer. (1 min cooldown)',
      flavor: 'It has heard every bug explained out loud, and never once interrupted.',
      icon: 'duck',
    },
    {
      slot: 'trinket-2',
      name: 'Spectacles of the Long Session',
      rarity: 'epic',
      type: 'Glasses',
      stats: {
        main: { name: 'Engineering', value: 28, cites: [{ in: 'project', id: 'twind' }] },
        secondary: { name: 'Performance', value: 20, cites: [{ in: 'project', id: 'twind' }] },
      },
      use: 'reveals hidden whitespace for 15 sec. (2 min cooldown)',
      flavor: 'For staring at a diff until it confesses.',
      icon: 'glasses',
    },
    {
      slot: 'main-hand',
      name: 'Keyboard of Two Migrations',
      rarity: 'legendary',
      type: 'Keyboard',
      stats: {
        main: { name: 'Engineering', value: 42, cites: [{ in: 'project', id: 'acteamo' }] },
        secondary: { name: 'Performance', value: 24, cites: [{ in: 'project', id: 'acteamo' }] },
      },
      flavor: 'The Escape key is the most worn, for legacy reasons.',
      real: 'SteelSeries Apex Pro',
      icon: 'keyboard',
    },
    {
      slot: 'off-hand',
      name: 'Tome of Written Specs',
      rarity: 'legendary',
      type: 'Tome',
      stats: {
        main: {
          name: 'AI Workflow',
          value: 42,
          cites: [{ in: 'role', id: 'ctaima', has: 'Applied spec-driven development' }],
        },
        secondary: {
          name: 'Quality',
          value: 24,
          cites: [{ in: 'role', id: 'ctaima', has: 'Applied spec-driven development' }],
        },
      },
      flavor: 'The rare tome read before the battle, not after.',
      icon: 'tome',
    },
  ],

  attributes: [
    { label: 'Experience', value: '10+ years', cite: { in: 'summary' } },
    { label: 'Build time', value: '−94%', cite: { in: 'project', id: 'acteamo' } },
    { label: 'Initial JS chunk', value: '−30%', cite: { in: 'project', id: 'twind' } },
    { label: 'Largest party led', value: '8', cite: { in: 'role', id: 'cleveroad', has: 'Led a team of 8 engineers' } },
    { label: 'Screens built', value: 'about 50', cite: { in: 'role', id: 'datacave', has: 'around 50 screens' } },
    {
      // The bullet says the product he built was used by them: never word it as his own clients.
      label: 'Client companies using Acteamo',
      value: 'about 100',
      cite: { in: 'role', id: 'datacave', has: 'around 100 client companies' },
    },
  ],

  // In-character names for the projects' milestones, which the raids tab shows as bosses beside their labels.
  bosses: [
    { milestone: 'apunterra/web-portal', name: 'The Booking Portal Warden' },
    { milestone: 'apunterra/go-backend', name: 'The Gopher in the Deep' },
    { milestone: 'apunterra/mobile-app', name: 'The Pocket Wyrm' },
    { milestone: 'apunterra/public-launch', name: 'The Herald of Launch Day' },
    { milestone: 'lessonberg/app-and-api', name: 'The Elephant in the Vault' },
    { milestone: 'lessonberg/four-languages', name: 'The Four-Tongued Polyglot' },
    { milestone: 'lessonberg/live', name: 'The Keeper of the Open Gate' },
    { milestone: 'acteamo/angularjs-to-vue-2', name: 'The Revenant of AngularJS' },
    { milestone: 'acteamo/vue-2-to-vue-3', name: 'The Vue Shapeshifter' },
    { milestone: 'acteamo/webpack-to-vite', name: 'The Webpack Behemoth' },
    { milestone: 'twind/module-adr', name: 'The Archivist of Decisions' },
    { milestone: 'twind/module', name: 'The Inquisitor of Incidents' },
    { milestone: 'twind/bundle-and-lcp', name: 'The Bloated Chunk' },
  ],

  achievements: [
    {
      title: 'Build Time −94%',
      text: 'Cut build time by 94% (43s to 2.6s) by moving the build tooling from Webpack to Vite.',
      cites: [{ in: 'role', id: 'datacave', has: 'Cut build time by 94%' }],
    },
    {
      title: 'Led a Party of 8',
      text: 'Led a team of 8 engineers through the full product cycle, from roadmap to delivery and maintenance.',
      cites: [{ in: 'role', id: 'cleveroad', has: 'Led a team of 8 engineers' }],
    },
    {
      title: 'Two Migrations',
      text: 'Led two frontend migrations with a redesign, AngularJS to Vue 2 and then Vue 2 to Vue 3, and made the architectural decisions for each.',
      cites: [{ in: 'role', id: 'datacave', has: 'Led two frontend migrations' }],
    },
    {
      title: 'Solo Clear',
      text: "Built Twind's Inspections and Incidents module alone, in React and TypeScript, to WCAG accessibility standards.",
      cites: [{ in: 'role', id: 'ctaima', has: 'Built the Inspections and Incidents module on my own' }],
    },
    {
      title: 'Lighter Pack',
      text: 'Cut the initial JS chunk by 30% (1.3 MB to 0.9 MB) by lazy-loading a large third-party library, which also improved LCP from 1.7s to 1.1s.',
      cites: [{ in: 'role', id: 'ctaima', has: 'Cut the initial JS chunk' }],
    },
    {
      title: 'Lone Shipwright',
      text: 'Built Apunterra and Lessonberg alone, each a whole product, from design to operations.',
      cites: [
        { in: 'project', id: 'apunterra' },
        { in: 'project', id: 'lessonberg' },
      ],
    },
    {
      title: 'Keeper of Records',
      text: "Authored the Architecture Decision Record defining a module's architecture, and contributed to a second.",
      cites: [{ in: 'role', id: 'ctaima', has: 'Authored the Architecture Decision Record' }],
    },
    {
      title: 'From Recruit to Raid Leader',
      text: 'Progressed from Frontend Developer to Tech Lead at Computools, delivering 4 major projects along the way.',
      cites: [{ in: 'role', id: 'computools', has: 'Progressed from Frontend Developer to Tech Lead' }],
    },
  ],

  // Reputation, from the highest rank down: the page shows the real level beside each standing.
  standings: {
    Native: { name: 'Exalted', rank: 8 },
    C1: { name: 'Revered', rank: 7 },
    B1: { name: 'Honored', rank: 6 },
  },

  // His machines and his companion pets: his things, not CV facts, so they live here and cite nothing. A mascot's flavor
  // jokes about the mascot, never about the product: no audience, no traction.
  mounts: [
    {
      id: 'tower',
      kind: 'mount',
      name: 'Armored Tower of 128 Gigabytes',
      real: 'Desktop with a Core i9-12900K, an RTX 3080, 128 GB of RAM and six SSDs (7.75 TB in all) on an ASUS ROG Strix Z690-F, and a 34-inch Samsung ultrawide',
      flavor: 'Roars like a dragon whenever a build starts.',
      icon: 'tower',
    },
    {
      id: 'notebook',
      kind: 'mount',
      name: 'Obsidian Notebook of the Road',
      real: 'MacBook Pro M6 with 32 GB',
      flavor: 'The only mount that fits in a backpack.',
      icon: 'notebook',
    },
    {
      id: 'strider',
      kind: 'mount',
      name: 'Couch Strider of Leisure',
      real: 'PS5 Pro on a Philips 55-inch OLED (55OLED854), for fun',
      flavor: 'Never leaves the couch, and still crosses whole worlds.',
      icon: 'console',
    },
    {
      id: 'whiskerstein',
      kind: 'pet',
      name: 'Professor Whiskerstein',
      real: "Lessonberg's mascot",
      flavor: 'Holds a quill, a doctorate and a very low opinion of typos.',
      portrait: 'whiskerstein.webp',
    },
    {
      id: 'slotly',
      kind: 'pet',
      name: 'Slotly the Sloth',
      real: "Apunterra's mascot",
      flavor: 'Never in a hurry, and never late for a slot.',
      portrait: 'slotly.png',
    },
    {
      id: 'orpheus',
      kind: 'pet',
      name: 'Orpheus',
      real: 'A real cat',
      flavor: 'Reviews the code by walking across the keyboard.',
      portrait: 'orpheus.webp',
    },
  ],
});

// A removed or reworded fact fails the build here, naming the item that cited it, rather than ship a stale line.
const problems = citationProblems(cv, fantasy);
if (problems.length > 0) {
  throw new Error(`The fantasy data states what the CV data no longer says:\n${problems.join('\n')}`);
}

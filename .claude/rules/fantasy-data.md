---
paths:
  - "src/data/fantasy.ts"
  - "src/data/fantasy-schema.ts"
  - "src/data/fantasy-icons.ts"
  - "src/lib/fantasy/{facts,pictures,raids,sheet}.ts"
  - "src/assets/fantasy/**"
  - "src/components/fantasy/**"
  - "src/pages/fantasy/**"
  - "src/layouts/FantasyLayout.astro"
  - "src/styles/fantasy.css"
  - "src/pages/og/fantasy.astro"
  - "tests/unit/fantasy-{character,data,facts,icons,pets,raids}.test.ts"
  - "tests/e2e/fantasy-tabs.spec.ts"
---

# Fantasy mode's data: its citations of the CV data, the real things, the social image, icons and credits

- The icons are game-icons.net's, licensed CC BY 3.0, vendored unmodified from the commit `fantasy-icons.ts` names in `ICON_SOURCE`: byte for byte, in the repo, never hotlinked (site spec §7.5). They live in `src/assets/fantasy/icons/` at their path in the source repository, beside a README giving the source, the license and the icons per author.
- A new icon is downloaded from that commit, never edited, and added to `ICONS`; a new author goes into `ICON_AUTHORS` with the name and address the repository's license.txt gives. `fantasy-icons.test.ts` fails on a file without a reference, a reference without a file, a file in another shape, or an author it doesn't know.
- Every page that shows an icon shows the credits, from `iconCredits`: each author once ("Icons made by", as the license file asks), with a link to each icon's page on game-icons.net. An image can't carry links, so one that shows icons credits them in a line of its own text, `iconCreditLine` over the icons it shows: "Icons made by" their authors, from game-icons.net, the license, recolored.
- Nothing of Blizzard's: no asset, font, texture, logo or name, and never the word "Armory" (site spec §7.1, §7.5). The paper-doll layout is a convention RPGs share; the icons, frame art, textures, fonts and names are original or credited.
- The recoloring happens at build: `iconSymbol` (`icons.ts`) turns a vendored file into a sprite symbol with only its white path, without the black square and without a fill, so CSS colors it. A file in any other shape throws rather than pass through markup nobody checked.
- Fantasy wording cites the CV data and never restates a fact on its own: every Equip line, attribute and achievement in `fantasy.ts` carries a `FactRef` (`fantasy-schema.ts`) to the entry it states, a boss name is keyed to its milestone, and each says no more than its entry: its numbers, its verbs. A fact changes in the CV data, never here.
- A number in an Equip line, attribute, achievement or boss name (digits, or a number word from two up; not "one", which ordinary prose uses) must be a number of the cited entry, written the same way: "seven" where the headline spells it, "8" where the bullet has the digit. Numbers are tokens, so "8" is not in "18". `citationProblems` (`facts.ts`) checks it, and `fantasy.ts` throws on import when it finds anything, naming the item, so a removed or reworded fact fails the build (site spec §4, §7.3).
- A role's bullet is cited by a phrase only that bullet contains (`has`): bullets have no ids, and an index would point at another bullet once one is inserted. A phrase that matches no bullet, or more than one, is a problem the check reports.
- Flavor, makes and models, mount specs and the buff carry no CV fact and cite nothing. Flavor is one joke per item, stored without the quotation marks the page adds, as an Equip line is stored without its "Equip: ".
- The mounts are his machines with their real specs, which are not CV facts: real-item details, machine specs and his cat's name live once, in `fantasy.ts`, never in the CV data (site spec §4). A mascot's flavor jokes about the mascot, never about its product's audience.
- Item level is derived, never written: the start year of the role behind the first fact the first Equip line cites, a work product counting as its employer's role (`factYear`, site spec §7.3). An item whose first fact is undated, or with no Equip line, has none.
- A boss is a milestone of the CV data: `raids.ts` reads each project's raid off its milestones, in order, so the boss count and the progress follow the data. Its in-character name (`bosses`, keyed `<project id>/<milestone id>`) is optional and never adds a claim: a number in it must be its project's, a name whose milestone is gone fails the import, and the milestone's label always shows beside it, or alone when there is no name.
- An item's `real` line is the make and model of an object Oleksandr named, shown without a label, and only when it adds to the type: a ring's type is "Wedding ring", and it has none. Nothing a visitor reads on the fantasy pages, descriptions included, speaks of Oleksandr as "he" or "his" (site spec §7.3; `fantasy-tabs.spec.ts`): Equip lines and achievements name no person.
- The character sheet's social image, the screenshot of /og/fantasy, shows the name, the guild tag, the class line, the sixteen gear icons in their rarity frames, the site's host and the gear icons' credit. A change to a guild tag, the class line or the gear changes it: run `pnpm build && pnpm assets` and commit the new image with the change. The social image's unit test and `pnpm check:assets` fail on a stale tag, class line or credit; nothing catches a stale icon or rarity, since pixels are never compared. The unit test also keeps the image under 300 000 bytes, since messengers are reported to drop larger previews: gradients compress poorly, so the card keeps one small glow and the glows of its frames and name.
- Reputation shows the real level beside the standing ("Revered (C1)"), so the game word never stands in for the fact. `standings` gives each level the CV data has a standing and a rank out of `STANDING_RANKS`; a level without one fails the import.
- Each pet sits on its slot in a portrait ring, its portrait or its icon; the tooltip shows no image. The pets' images in `src/assets/fantasy/pets/` are 128 px squares of the projects' own art, under 16 000 bytes, WebP or PNG with no metadata chunk (`fantasy-pets.test.ts`); the full-size sources stay out of the repo. A photo of Orpheus, when he sends one, is made the same way and replaces the cat icon.
- The character model is `character.png`, Oleksandr's own photo, cut out from its background and graded toward the sheet's light on his machine, never through an online service. It is small and carries no metadata, never the original (`fantasy-character.test.ts`): a truecolor PNG with alpha, since a palette made his skin grainy, at most 1 004 px tall (two pixels for each of the desktop's 272) and under 800 000 bytes. A clear pixel holds no color, or the background could be read back out of the file. A new cutout follows the recipe in site spec §7.5 and changes only the background, the framing, the color and the light, never his face, body or clothes. The gold rim is equal on both shoulders and gone by the upper arm: a warm band down a sleeve looks like a leftover of the cut.
- The label under him, "Appearance: interview transmog", explains the blazer, which his gear doesn't list. It belongs to the photo: a drawn stand-in would carry none.

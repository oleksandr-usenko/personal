---
paths:
  - "src/assets/fantasy/**"
  - "src/data/fantasy-icons.ts"
  - "src/data/fantasy.ts"
  - "src/data/fantasy-schema.ts"
  - "src/lib/fantasy/**"
  - "tests/unit/fantasy-*.test.ts"
---

# Fantasy mode: the character sheet, its data, icons and credits

- The icons are game-icons.net's, licensed CC BY 3.0, vendored unmodified from the commit `fantasy-icons.ts` names in `ICON_SOURCE`: byte for byte, in the repo, never hotlinked (site spec §7.5). They live in `src/assets/fantasy/icons/` at their path in the source repository, beside a README giving the source, the license and the icons per author.
- A new icon is downloaded from that commit, never edited, and added to `ICONS`; a new author goes into `ICON_AUTHORS` with the name and address the repository's license.txt gives. `fantasy-icons.test.ts` fails on a file without a reference, a reference without a file, a file in another shape, or an author it doesn't know.
- Every page that shows an icon shows the credits, from `iconCredits`: each author once ("Icons made by", as the license file asks), with a link to each icon's page on game-icons.net.
- Nothing of Blizzard's: no asset, font, texture, logo or name, and never the word "Armory" (site spec §7.1, §7.5). The paper-doll layout is a convention RPGs share; the icons, frame art, textures, fonts and names are original or credited.
- The recoloring happens at build: `iconSymbol` (`icons.ts`) turns a vendored file into a sprite symbol with only its white path, without the black square and without a fill, so CSS colors it. A file in any other shape throws rather than pass through markup nobody checked.
- Fantasy wording cites the CV data and never restates a fact on its own: every Equip line and attribute in `fantasy.ts`, and every achievement and boss name as they come, carries a `FactRef` (`fantasy-schema.ts`) to the entry it states, and says no more than that entry: its numbers, its verbs. A fact changes in the CV data, never here.
- A number in an Equip line, attribute, achievement or boss name (digits, or a number word from two up; not "one", which ordinary prose uses) must be a number of the cited entry, written the same way: "seven" where the headline spells it, "8" where the bullet has the digit. Numbers are tokens, so "8" is not in "18". `citationProblems` (`facts.ts`) checks it, and `fantasy.ts` throws on import when it finds anything, naming the item, so a removed or reworded fact fails the build (site spec §4, §7.3).
- A role's bullet is cited by a phrase only that bullet contains (`has`): bullets have no ids, and an index would point at another bullet once one is inserted. A phrase that matches no bullet, or more than one, is a problem the check reports.
- Flavor, the real thing, mount specs and the buff carry no CV fact and cite nothing. Flavor is one joke per item, stored without the quotation marks the page adds, as an Equip line is stored without its "Equip: ".
- Item level is derived, never written: the start year of the role behind the first fact the first Equip line cites, a work product counting as its employer's role (`factYear`, site spec §7.3). An item whose first fact is undated, or with no Equip line, has none.
- The real thing is named only for an object Oleksandr named, in the third person ("His wedding ring", never "My"), and never depends on what the hero's square crop shows.

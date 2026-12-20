---
paths:
  - "src/assets/fantasy/**"
  - "src/data/fantasy-icons.ts"
  - "src/data/fantasy.ts"
  - "src/data/fantasy-schema.ts"
  - "src/lib/fantasy/**"
  - "tests/unit/fantasy-*.test.ts"
  - "src/pages/fantasy/**"
  - "src/components/fantasy/**"
  - "src/components/ModeSwitch.astro"
  - "src/layouts/FantasyLayout.astro"
  - "src/styles/fantasy.css"
  - "tests/e2e/fantasy-*.spec.ts"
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
- Every fantasy page renders through `FantasyLayout.astro`: the tab bar and the switch, the character header first in `main` on a tab, the footer with the credits, and the icon sprite. So every one is `noindex`, and the sitemap's filter leaves out every address with `/fantasy` in it.
- Colors are the twelve tokens in `fantasy.css`'s `:root`; any other color is a `color-mix()` of them, never a new hex. Rarity-colored text sits only on base, panel or the tooltip surface, where it keeps 4.5:1 (`fantasy-contrast.test.ts`), so panels behind text are flat, and the glow's brightest point stays dark enough for muted text.
- A rarity is always also in words: a name's color never carries it alone (WCAG 1.4.1).
- Nothing is set in italic, flavor lines included: the fonts have no italic face, and adding one would change the main site's font files.
- Fantasy pages never ship the main site's styles, nor the reverse: the fantasy layout imports `fantasy.css`, and nothing a formal page renders imports it.
- `ModeSwitch.astro` has no styles of its own: each theme styles `.mode-switch` at the same position and size (placed against the page, so no ancestor of it is positioned), so it holds still between the modes. The current mode carries `aria-current="true"`, never `"page"`: it marks a mode, not the page.
- `ItemSheet.tsx`, the paper doll, is the site's only island, hydrated `client:idle`, and its state lives in `sheet-state.ts`, a reducer tested on its own. Its props are plain strings, never the CV object or icon markup. A new island needs state in the browser that CSS or a few lines of script can't hold, and an ADR.
- A tooltip is a disclosure: a real button with `aria-expanded`, its content right after it, never hover-only. Hover opens it only on a wide screen with a mouse; a click, a key or a tap pins it. From 900 px it opens beside its slot, placed by CSS alone; below, it is a bottom sheet with a Close button.
- A tooltip shows, top to bottom: the name in its rarity's color, the rarity in words, the item level when there is one, the slot and the type, the Equip lines in green, the flavor in gold, upright and in quotation marks (site spec §7.3), and the real thing when there is one.
- Every item's facts are also in `GearList.astro`'s closed list after the doll, static HTML that works when the island fails to load or JavaScript is off.
- An end-to-end test of the island waits for `islandsReady` first: before React has hydrated, the slots render but do nothing.

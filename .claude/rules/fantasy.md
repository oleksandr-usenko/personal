---
paths:
  - "src/assets/fantasy/**"
  - "src/data/fantasy-icons.ts"
  - "src/lib/fantasy/**"
  - "tests/unit/fantasy-*.test.ts"
---

# Fantasy mode: the character sheet, its data, icons and credits

- The icons are game-icons.net's, licensed CC BY 3.0, vendored unmodified from the commit `fantasy-icons.ts` names in `ICON_SOURCE`: byte for byte, in the repo, never hotlinked (site spec §7.5). They live in `src/assets/fantasy/icons/` at their path in the source repository, beside a README giving the source, the license and the icons per author.
- A new icon is downloaded from that commit, never edited, and added to `ICONS`; a new author goes into `ICON_AUTHORS` with the name and address the repository's license.txt gives. `fantasy-icons.test.ts` fails on a file without a reference, a reference without a file, a file in another shape, or an author it doesn't know.
- Every page that shows an icon shows the credits, from `iconCredits`: each author once ("Icons made by", as the license file asks), with a link to each icon's page on game-icons.net.
- Nothing of Blizzard's: no asset, font, texture, logo or name, and never the word "Armory" (site spec §7.1, §7.5). The paper-doll layout is a convention RPGs share; the icons, frame art, textures, fonts and names are original or credited.
- The recoloring happens at build: `iconSymbol` (`icons.ts`) turns a vendored file into a sprite symbol with only its white path, without the black square and without a fill, so CSS colors it. A file in any other shape throws rather than pass through markup nobody checked.

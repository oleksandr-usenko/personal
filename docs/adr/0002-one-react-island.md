# 2. One React island: the paper doll

Date: 2026-12-20. Status: accepted; its hydration amended by ADR 3; since 2026-12-24 an item's icon reaches the island as an image's address and `srcset`, no longer an id in the page's sprite.

## Context

ADR 1 chose Astro, with React islands for fantasy mode's interactive parts. Phase 2 builds the character sheet, and each part that reacts to the visitor could be an island or plain HTML with a little script:

- The paper doll's tooltips. One is open at a time. Hover opens one where there is a mouse and room beside the slot. A click, Enter, Space or a tap pins one. Escape, a press outside the sheet, focus leaving the item, or its Close button closes it. On a phone it is a bottom sheet.
- The tab bar, which is links to static routes.
- The Formal | Fantasy switch, which is a link, with the golden haze in CSS.
- The guild invite form, which is the site's contact form, enhanced by a small script as it is on the main site.

Only the tooltips hold state in the browser that changes with what the visitor does. The rest work as HTML and CSS, with a few lines of script at most. The spec makes the sheet the place where React shows (site spec §9, §10), and React is the largest download on any page that hydrates it.

## Decision

- `ItemSheet.tsx`, the paper doll, is the site's only island, hydrated with `client:idle` (`client:afterpaint` since ADR 3).
- Its state lives in a plain reducer, `sheet-state.ts`, tested on its own. The component only wires events to it.
- Its props are plain strings: each item's name, rarity in words, slot, type, lines and icon id. It never receives the CV object or icon markup, and the icons come from the page's sprite.
- Its markup renders on the server. Every item's facts are also in a closed list after it, `GearList.astro`, which is static HTML, so nothing depends on the island loading.
- The tab bar, the switch and the form stay without React: links, CSS and small scripts.
- A new island needs state in the browser that CSS or a few lines of script can't hold, and an ADR of its own.

## Consequences

- The formal pages ship no React. An island's renderer loads only where a page uses one, and `/`, `/cv`, the 404 page and `/contact/sent` build byte for byte as they did before React was added.
- `/fantasy` loads React and react-dom, 68 704 bytes gzipped, which keeps it well within the page's 102 400-byte budget. The page's own JavaScript, the island and Astro's island loader, is 3 770 bytes of its 30 720. Lighthouse holds every budget on the page: each category scores 1.00, LCP is 1.06 s, CLS is 0 and Total Blocking Time is 0 ms.
- Until React hydrates, at the first idle moment, a slot's button does nothing. The list below the doll has every fact in the meantime, and end-to-end tests wait for hydration before they press anything.
- The server entry imports every renderer, so the contact function now carries React's server renderer, though no on-demand route uses React. A change to the function is checked on a deployed preview before release.

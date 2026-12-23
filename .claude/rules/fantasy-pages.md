---
paths:
  - "src/pages/fantasy/**"
  - "src/components/fantasy/**"
  - "src/components/{ModeSwitch,ModeReveal}.astro"
  - "src/layouts/FantasyLayout.astro"
  - "src/pages/og/fantasy.astro"
  - "src/styles/{fantasy,haze,home,site-switch}.css"
  - "src/pages/index.astro"
  - "src/scripts/guild-invite.ts"
  - "src/lib/fantasy/{after-paint,tabs}.ts"
  - "src/lib/mode-switch.ts"
  - "tests/unit/fantasy-{contrast,after-paint,sheet-state,mode-switch,haze}.test.ts"
  - "tests/e2e/fantasy-*.spec.ts"
---

# Fantasy mode's pages: the layout and tabs, the look, the island and its tooltips, the Guild invite panel

- Every fantasy page renders through `FantasyLayout.astro`: the tab bar and the switch, the character header first in `main` on a tab, the footer with the credits, and the icon sprite. So every one is `noindex`, and the sitemap's filter leaves out every address with `/fantasy` in it.
- Each tab is its own static route in `src/pages/fantasy/`, listed in `FANTASY_TABS` in the bar's order, so it can be shared and works without JavaScript (site spec §7.4). It renders through the layout with its `tab`: the name is the `h1`, the tab's label the first `h2`.
- A bar is decoration, `aria-hidden` and filled by a custom property, and its words say the same: a raid's status ("Cleared", or "3/4 bosses"), a standing and its level. Never a `progress` element or a `progressbar` role, which would say it twice.
- Colors are the thirteen tokens in `fantasy.css`'s `:root`; any other color is a `color-mix()` of them, never a new hex. The one exception is forced colors (Windows high contrast), where the browser drops every fill: there the current tab and mode take the system's `Highlight` pair. Rarity-colored text sits only on base, panel or the tooltip surface, where it keeps 4.5:1 (`fantasy-contrast.test.ts`), so panels behind text are flat, and the glow's brightest point stays dark enough for muted text.
- A rarity is always also in words: a name's color never carries it alone (WCAG 1.4.1).
- Nothing is set in italic, flavor lines included: the fonts have no italic face, and adding one would change the main site's font files.
- Fantasy pages never ship the main site's styles, nor the reverse: the fantasy layout imports `fantasy.css`, and nothing a formal page renders imports it.
- `ModeSwitch.astro` has no styles of its own: each theme styles `.mode-switch` at the same position and size (placed against the page, so no ancestor of it is positioned), so it holds still between the modes. The current mode carries `aria-current="true"`, never `"page"`: it marks a mode, not the page.
- The golden haze's values (site spec §7.1) live in `haze.css`, the only file with `@view-transition`, always inside the reduced-motion query. Getting it is what opts a page in, so it never joins a stylesheet that another page shares: `FantasyLayout.astro` imports it for the fantasy pages, and the home page gets it through `home.css` and `site-switch.css`, which only that page loads. Imported by `index.astro` itself, it would be written into the HTML, which has to fit a first response (ADR 3): `pnpm check:build` fails then. Its colors are the spec's own hex values, not the sheet's tokens, because both modes play it. Its last rule turns off the browser's own fade for a transition no script named (JavaScript off, or the script failed): a new `Arrival` joins that rule's list.
- The arriving page decides what plays, in the inline script `ModeReveal.astro` writes from `mode-switch.ts`. That file's two functions, `cameFrom` and `arrivalFor`, stay self-contained (no imports, no helpers), because their source text is what ships. The script names the Navigation API only behind `typeof`, trusts the referrer only on a page's first reveal after a fresh navigation, and skips the transition when unsure, handling the `ready` promise a skip rejects, which would otherwise log a page error. The page being left runs it too: on `pageswap` it skips a transition for which `arrivalFor` gives nothing, since a next page that doesn't opt in, such as `/cv`, has no script to handle the error the browser would log there.
- Within fantasy mode only two tab pages crossfade; any other move plays nothing. An end-to-end test reads what played from `data-arrival` on `<html>` (the panel's `data-arrived` is something else) and waits for it, since `pagereveal` can come after `load`.
- `ItemSheet.tsx`, the paper doll and the mounts' grid, is the site's only island, and its state lives in `sheet-state.ts`, a reducer tested on its own. Its props are plain strings, never the CV object or icon markup. A new island needs state in the browser that CSS or a few lines of script can't hold, and an ADR.
- An island hydrates `client:afterpaint` (`after-paint.ts`), never `client:idle`: React waits for the first paint, at most 3 s (not at all in a browser that reports no paints), then for an idle moment. On the Windows machine measured, a cold browser spent half a second compiling the sheet's shaders before that frame, and Lighthouse counts whatever loaded meanwhile toward LCP whenever Chrome logs the LCP a microsecond after the FCP (ADR 3, and the testing rules). The Guild invite panel's scripts follow the same rule: they wait in an inert `<template>` until `afterFirstPaint` puts them in the page, each from a component of its own, since Astro leaves a script written straight into a template unprocessed. An end-to-end test that clicks a call or sends the form waits for `inviteReady` first.
- The character model's photo loads eagerly at `fetchpriority="low"`: without that hint, even a 5 KB image takes the forced case over the LCP budget (ADR 3). Measure that case, with `pnpm build && pnpm lcp:forced`, before adding another image to the first screen. The photo's ratio is fixed in the CSS, so nothing moves when it arrives.
- A tooltip is a disclosure: a real button with `aria-expanded`, its content right after it, never hover-only. Hover opens it only on a wide screen with a mouse; a click, a key or a tap pins it. From 900 px, in both layouts, it opens beside its slot into the middle column (the doll's model, the grid's centrepiece), never over another slot and always inside the sheet, placed by CSS alone; its bridge reaches the slot's edge, so a pointer crossing a pixel at a time keeps it open. Below, it is a bottom sheet with a Close button.
- A tooltip shows, top to bottom: the name in its rarity's color, the rarity in words, the item level when there is one, the slot and the type, the Equip lines in green, the flavor in gold, upright and in quotation marks (site spec §7.3), and the real thing when there is one.
- Every item's facts are also in `GearList.astro`'s closed list after the sheet, static HTML that works when the island fails to load or JavaScript is off.
- An end-to-end test of the island waits for `islandsReady` first: before React has hydrated, the slots render but do nothing.
- Every tab ends with the Guild invite panel (`GuildInvite.astro`), which the layout renders last in `main`: always visible, never collapsed or behind a click, since contact is the site's one job (site spec §7.1, §8).
- The character header's calls to action are plain links to the panel, one per entry of `openTo` in its order, the first one primary. With JavaScript a call also picks its topic, focuses the name field and highlights the panel briefly (`guild-invite.ts`); under reduced motion nothing moves.
- The panel's heading and intro are in character; its labels, privacy note and errors are in plain words, the home form's (site spec §8).
- Its result pages are `/fantasy/sent` and `/fantasy/error`, through the layout without a tab: the bar and the footer, without the character header or the panel.

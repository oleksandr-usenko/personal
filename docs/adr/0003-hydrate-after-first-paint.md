# 3. The sheet hydrates after its first paint

Date: 2026-12-21. Status: accepted. Amends ADR 2, which hydrated the island with `client:idle`. Extended on 2026-12-22 to the Guild invite panel's scripts.

## Context

`pnpm lhci` failed at random on `/fantasy` and `/fantasy/mounts`: in about one sample in three, the simulated LCP was the FCP plus 900 or 1 050 ms, far over the 1.5 s budget, while the page and its requests were the same as in a passing sample. `/cv` took the same kind of step, plus 450 ms, and stayed under budget only because its step was smaller.

The traces showed two things.

- **What switches.** Chrome logs the first contentful paint and the LCP candidate as two trace events. In every slow sample the LCP event came one microsecond after the FCP event; in every fast sample the two were equal. Where in Chrome that microsecond comes from wasn't traced. Lighthouse 13's simulation (Lantern) estimates LCP from FCP's small graph only when the two are exactly equal and the LCP is text. Otherwise it counts every request that finished before the observed paint as one LCP may depend on. Moving the LCP event back by that microsecond, and changing nothing else, brought a slow `/fantasy` sample from 2 111 ms to 1 061 ms. The page can't change that switch.
- **Why the step is so large here.** In a fresh browser profile, as Lighthouse uses, the GPU process compiles a shader for each kind of drawing the sheet uses before it can show the first frame: its gradients, glows, frames and icons. On the Windows machine measured this took about 500 ms (some 30 pipelines, compiled with D3D11's FXC), so the first paint came 450 to 730 ms after the page started loading, long after the last request. `client:idle` fetched React at the first idle moment, about 100 ms in, before the name was on screen. So when the switch flipped, the island's three scripts were in the LCP estimate, and react-dom, 66 KB gzipped, alone added most of the step. With no stylesheet at all the first paint still came at 160 to 220 ms, later than the scripts. Simplifying the sheet's look to paint sooner would not have won that race. `/` and `/cv` load no island, and their step stays under budget.

## Decision

- The island hydrates with `client:afterpaint`, a client directive the site registers in its Astro config (`src/lib/fantasy/after-paint.ts`). It waits for the first contentful paint to be reported, which happens once that frame is on screen, then for the next idle moment, as `client:idle` does.
- A browser that reports no paint entries gets `client:idle`'s behavior. A tab that never paints, such as one opened in the background, hydrates after 3 s anyway.
- Nothing that the first paint doesn't need loads before it: a later island takes the same directive.
- The Guild invite panel's scripts (the contact form's and its own) follow the same rule. They wait in an inert `<template>`, which the browser neither fetches from nor runs, until a small inline loader puts them in the page through the same gate, `afterFirstPaint`. Until then the calls to action are plain links and the form a plain post, as without JavaScript.
- The contact form's script has one script tag, in a component both forms render (`ContactScript.astro`). Astro inlines a small script only while nothing else in the bundle imports it.

## Consequences

- With the switch forced on every sample (the LCP event moved one microsecond after the FCP), the worst simulated LCP fell from 2 106 to about 1 355 ms on `/fantasy` and from 1 955 to about 1 430 ms on `/fantasy/mounts`. When the switch flips, the estimate now counts only the document, the stylesheet, the three fonts, the favicon and, on the mounts page, the pets' portraits.
- The switch itself remains, in Chrome and Lighthouse, and still takes `/` to about 1 355 ms and `/cv` to about 1 360 ms when it flips. A change that loads more before the first paint can bring the random failure back, so a passing `pnpm lhci` run proves little on its own: the reports' LCP minus FCP shows whether a sample took the larger graph.
- The first paint comes no sooner, and the slots start working a little later, once the page is on screen. Until then they do nothing, and the list below the sheet has every fact, as before.
- The directive is 514 bytes of inline script (349 gzipped) on the two pages with the island, within their budget. The formal pages don't change.
- The panel first shipped with its scripts loading at once, and sharing the contact form's script turned it into two files on `/` too. With the switch forced, five samples per page, `/fantasy` came to 1 504 to 1 508 ms and `/` to 1 502 to 1 506 ms, over the budget. With this change both `/fantasy` and `/` are back at about 1 355 ms, as before the panel. `/fantasy/mounts` stayed at 1 353 to 1 430 ms throughout. The loader that puts the scripts in the page adds 546 bytes of inline script to every tab.
- In the build, the panel's scripts and the home page's are inline, so none of them is a request. A script that grows past Astro's inline limit, or a second script tag that imports the same module, turns them into files again: behind the gate on the fantasy pages, but before the first paint on `/`.
- A linked stylesheet costs the same as a script file before the first paint. When the home page's Formal | Fantasy control was first styled in `site.css`, that file outgrew the 4 096 bytes Astro writes into a page and became a second linked stylesheet: with the switch forced, `/` came to 1 503 to 1 506 ms, over the budget, and `pnpm check:build` passed. That check now limits how many stylesheets a page may link.

---
paths:
  - "tests/**"
  - "playwright.config.ts"
  - "vitest.config.ts"
  - "lighthouserc.json"
  - "lighthouserc.fantasy.json"
  - ".github/workflows/**"
---

# Tests

- Unit tests (`tests/unit/`) run in Vitest through Astro's `getViteConfig`. They test modules directly, with fakes passed in (`fetchFn`, `now`, the handler's dependencies), and never reach Mailgun or the network. They pass without `.env`, as CI runs them.
- End-to-end tests (`tests/e2e/`) run in Playwright, Chromium only, against the dev server `playwright.config.ts` starts on :4321, or on `E2E_PORT`, with `E2E_ENV` (a dry run and a high rate limit). It never reuses a server already on that port, which may run another checkout's code: a busy port fails the run. Stop your own dev server first, or set `E2E_PORT` to run beside another checkout's.
- A test of how the page handles the endpoint's answers stubs `/api/contact` with `page.route`; a test of the whole flow posts through the dry run.
- A test of motion reads the browser's own animations (`getAnimations()`: names, count, end time) and computed styles. It never compares pixels, and real time never decides it: `page.clock`, installed and paused, runs the hover's delay, and a cover's animations are stopped wherever they set off, so the test moves their time itself. A test that nothing plays or opens waits for something the browser reports (the new page's first paint, or two frames, `frames.ts`), never for a timeout.
- A home page's scripts for the form, the covers and the haze's warm-up load after its first paint (ADR 3). A test that needs one waits for `homeReady` (`tests/helpers/late.ts`) first, and before it pauses `page.clock`, whose timers load them.
- A phone check uses `PHONE_PATTERN` (`tests/helpers/phone.ts`), never a real number.
- The specs for `/`, `/cv`, `/404` and the translated pages check their links to other sites with `expectExternalLinksOpenInNewTab` (`tests/helpers/external-links.ts`): a new tab, `rel="noopener noreferrer"` and the hidden note in the link's name.
- Each page's spec runs axe with the tags wcag2a, wcag2aa and wcag21aa and expects no violations.
- A new test is watched failing before the code it covers exists.
- CI (`ci.yml`) runs on every push and pull request: type check, unit tests, build, end-to-end tests, `pnpm check:build`, `pnpm check:assets` and Lighthouse, with the dummy settings of `E2E_ENV`. Its actions are pinned by commit SHA, with the version in a comment.
- The Lighthouse budgets in `lighthouserc.json` (each category at least 0.95, LCP at most 1.5 s, CLS at most 0.05, on `/`, `/cv`, `/es/`, `/es/cv` and `/uk/`) are never lowered: when one fails, fix the cause. `/es/` and `/uk/` have their slash because LHCI's server redirects an address without it, which Vercel doesn't, and that round trip alone can take a home page over the LCP budget (ADR 3). The fantasy pages have a run of their own, `lighthouserc.fantasy.json`, on `/fantasy` and `/fantasy/mounts`, the two pages that hydrate React, with the same budgets and the crawlability audit off, since their `noindex` fails that audit by design; `pnpm lhci` runs both, the sheet's reports going to `.lighthouseci/reports/fantasy/`. LCP and CLS are judged on the worst of the three runs (`aggregationMethod: pessimistic`), since LHCI's default takes the best and hides a shift that hits every other visit; `lighthouse-budgets.test.ts` pins all of it, and that both files hold the same assertions. Reports stay on disk in `.lighthouseci/` and reach CI as a workflow artifact, never public storage.
- An LCP that fails now and then, on a page that passes most runs, may be Lighthouse taking its larger graph, as on the fantasy pages (ADR 3). When Chrome logs the LCP candidate even a microsecond after the first contentful paint, Lantern counts every request that finished before the paint toward LCP, not only the render-blocking ones; `/` and `/cv` flip too and stay under budget, at about 1 430 and 1 360 ms. Before changing the page, compare those two trace timestamps in a slow and a fast sample. A passing run proves little: a report whose LCP equals its FCP took the small graph. `pnpm build && pnpm lcp:forced` takes the larger one in every sample, on the pages `pnpm lhci` covers; it is a tool to run by hand, not a check. So is `pnpm build && pnpm haze:first-play`, which measures whether a new browser shows the whole of the golden haze: CI can't tell, having no graphics card.
- Playwright's headless shell now and then freezes on a switch into fantasy: 2 of 637 such switches in a stress run, and it has done so with the haze's hold and without it. Whole Chromium wasn't seen doing it (0 of 757). So one such failure isn't by itself a sign of a broken haze; a second in a row is to be looked into.
- The instructions for Claude Code are tested too. `project-rules.test.ts` checks each rule file's globs against `git ls-files` (so `git add` a new file before running it), that a rule's globs cover the files it names, the root's list of rule files and the specs' index, their sizes, and that no bullet sits in two files.

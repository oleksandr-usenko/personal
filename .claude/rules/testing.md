---
paths:
  - "tests/**"
  - "playwright.config.ts"
  - "vitest.config.ts"
---

# Tests

- Unit tests (`tests/unit/`) run in Vitest through Astro's `getViteConfig`. They test modules directly, with fakes passed in (`fetchFn`, `now`, the handler's dependencies), and never reach Mailgun or the network. They pass without `.env`, as CI runs them.
- End-to-end tests (`tests/e2e/`) run in Playwright, Chromium only, against the dev server `playwright.config.ts` starts on :4321 with `E2E_ENV` (a dry run and a high rate limit). Astro refuses a second dev server in the same project, so stop any dev server you started yourself here before running them.
- A test of how the page handles the endpoint's answers stubs `/api/contact` with `page.route`; a test of the whole flow posts through the dry run.
- A phone check uses `PHONE_PATTERN` (`tests/helpers/phone.ts`), never a real number.
- Each page's spec runs axe with the tags wcag2a, wcag2aa and wcag21aa and expects no violations.
- A new test is watched failing before the code it covers exists.
- The instructions for Claude Code are tested too. `project-rules.test.ts` checks each rule file's globs against `git ls-files` (so `git add` a new file before running it), that a rule's globs cover the files it names, the root's list of rule files and the specs' index, their sizes, and that no bullet sits in two files.

# Oleksandr Usenko's personal site

The site at oleksandr-usenko.com, in English, Spanish and Ukrainian, for recruiters and B2B contract clients: its one job is that they get in touch. Astro 7, static output on Vercel, with one on-demand function for the contact form. React is one island, on the fantasy sheet.

- `/`: the main site (direction C, "armor off"). `/cv`: a one-page CV in the Swiss style that also prints to the downloadable PDF. `/es` and `/es/cv`: the same two in Spanish, with a PDF of their own. `/uk`: the home page in Ukrainian, whose readers get the English CV. `/fantasy` and its tabs: the character sheet, in English only, never the default and never indexed, reached by the switch on the home pages.
- `src/data/`: the CV data and its schema, each language's text for it and for the pages, and fantasy mode's data. `src/components/site/`, `src/components/cv/`, `src/components/fantasy/`, `src/layouts/`, `src/styles/`: the pages' parts; `src/assets/`: the portrait, the project covers' pictures, the main site's font files with their licenses, and fantasy mode's icons, pets' images and the character's photo. `src/lib/`: URLs, formatting, the list of languages and the way back from the character sheet to the visitor's language; `contact/`, the contact endpoint's logic; `fantasy/`, the character sheet's logic. `scripts/`: rendering the PDFs and the social images, checking the build, measuring speed, and writing the side-by-side page a translation's reader checks. `tests/unit/` (Vitest) and `tests/e2e/` (Playwright).
- Specs are in `docs/superpowers/specs/`, listed in its `README.md` under the names code and rules cite them by ("site spec §8"); keep a spec in step with the code when review changes a decision. Implementation plans stay out of git, in the ignored `.superpowers/plans/`, and out of pull requests: once built they only repeat the code and go stale. The phase 1 plan in `docs/superpowers/plans/` was committed before this rule and stays. Decisions with lasting consequences get an ADR in `docs/adr/`. The mockups the design was chosen from are in `docs/design/mockups/`.

## Commands

- Install: `pnpm install` (pnpm 8.15.4, Node 26). `.nvmrc` and `engines.node` name the same major, so CI tests the version Vercel runs (`node-version.test.ts`).
- Run locally: `cp .env.example .env` once, then `pnpm dev` (http://localhost:4321). The contact form runs dry there (`CONTACT_DRY_RUN=true`): it validates and answers, and logs instead of sending.
- Type-check: `pnpm check`
- Unit tests: `pnpm test`. One file: `pnpm exec vitest run tests/unit/format.test.ts`
- End-to-end tests: `pnpm test:e2e` (starts its own dev server on :4321, or on `E2E_PORT`, with test settings, and fails if that port is taken). One file: `pnpm test:e2e tests/e2e/seo.spec.ts`
- Generated files: `pnpm build && pnpm assets` renders the two CV PDFs, English and Spanish, and the four social images, each home page's and the character sheet's, into `public/`; run it after any change to a CV page, to what a social card shows, to the CV data or to a translation of it, and commit the files whose content changed, restoring the rest. `pnpm check:build` checks a build (the JavaScript budgets of the home pages, the CV pages and the fantasy pages, the fantasy pages' `noindex`, the sitemap, canonical URLs, the languages a page names, where its links lead, the career line's scroll animation); `pnpm check:assets` checks that the committed PDFs and social images match ones rendered with `pnpm assets --out .tmp/assets`.
- Lighthouse: `pnpm build && pnpm lhci` runs the performance, accessibility, best-practice and SEO budgets on every home page and CV page, then on `/fantasy` and `/fantasy/mounts` (`lighthouserc.fantasy.json`); reports land in `.lighthouseci/`.
- Measuring by hand: two tools, run after `pnpm build` with nothing else busy on the computer. Neither is a check. `pnpm lcp:forced` gives, for the pages `pnpm lhci` covers, the slower LCP that Lighthouse reports only now and then (ADR 3). `pnpm haze:first-play` shows whether a new browser plays the whole of the golden haze, which a switch into fantasy plays (site spec §7.1), and needs a graphics card.
- Build: `pnpm build`. Static files land in `.vercel/output/static`, the function in `.vercel/output/functions`. It needs the settings in `.env` or the environment, because `astro:env` checks them at build.
- Launch: the checklist in `docs/runbooks/launch.md`, most of it Oleksandr's own steps.
- Deploy: Vercel deploys `main` to production. Never push or merge to `main` without the user's go-ahead. The repository (`oleksandr-usenko/personal`) is public, so a push publishes.

## Rules

- TypeScript strict, ESM. Pages and anything static are Astro components; React only for an island that needs state in the browser.
- Write or update tests with every change. Run `pnpm check`, `pnpm test` and `pnpm test:e2e` before committing.
- No phone number anywhere: not on the site, in the PDF, the data, the tests, the docs or a commit. Tests look for one with `PHONE_PATTERN`, never with the real number. The source CV PDF is never committed.
- Every fact about Oleksandr lives once, in `src/data/cv.ts`: the home pages, the CV pages and the PDFs all read it from there. A translation (`cv.es.ts`, `cv.uk.ts`) holds the sentences and short labels made from it, each beside its English, and no fact of its own; the Ukrainian one holds only what the home page shows, and the name in Cyrillic as a label. The fantasy sheet takes only the name, the availability, the contacts and the projects from `cv.ts`; the rest of the character is invented, for fun.
- Everything in the repo is written to be public: no local file paths, private notes or unconfirmed claims in code, docs or these rules.
- A new dependency or an upgrade, and everything it pulls in, uses versions released at least two weeks ago. Pin direct dependencies exactly. `.npmrc`'s `resolution-mode=time-based` keeps transitive ones close to their parents' release dates; hold a younger one back with `pnpm.overrides` in `package.json`, and drop the override at the next upgrade of the package that pulled it in.
- Keys and secrets come only from the environment: Vercel's environment variables in production. `.env` is gitignored and holds the dummy values from `.env.example` for local work; never put a real key in it or in any tracked file.
## Working with agents

- Implementation is done by Opus: the main session when it runs on Opus, or agents with `model: "opus"`, fix-ups included; never a Fable agent. A Fable session only orchestrates and verifies, and sends a fix back to an Opus agent instead of writing it.
- Verifying output (reading diffs, running checks, spec and code reviews) and planning actions (implementation plans, deciding next steps) go to Fable subagents (`model: "fable"`), every time, even when nobody asked. When Fable's usage is at its limit, an Opus subagent reviews instead of waiting; say which model reviewed.
- Reviews stay full: each task gets its own. Time is saved only where it costs no quality: a finished task's review, read-only, runs while the next task is built.
- A subagent gets the `CLAUDE.md` its session loaded at the start. When the rules changed since, its prompt tells it to read the current `CLAUDE.md` and `.claude/rules/`.
- Subagents on Windows have saved non-ASCII characters as single cp1252 bytes, and Python rewrites have switched files to CRLF. Every implementer's prompt says to check each changed file with `iconv -f utf-8 -t utf-8` and keep LF, and before a merge the branch's changed files get the same check (`git ls-files --eol` shows the endings).
- Clean up without being asked: stop the servers you started, delete what a check created, and once work is merged remove its worktrees, branches and brainstorm mockups. Say what you cleaned.

## Rules for one area

The rules for one part of the code live in `.claude/rules/`, a file per topic. Each loads by itself when a file it covers (its `paths`) is read or edited. Before planning a change in an area without opening its code, or one that crosses areas, read the area's file. A new rule goes in its area's file, and in this one only when it holds everywhere; a new area gets a file and a line here once its first code exists. `tests/unit/project-rules.test.ts` checks the lists: every glob matches a tracked file, every file a rule names is in its `paths` unless the test says why not, and this list and `.claude/rules/` name the same files.

- `.claude/rules/content.md`: the CV data, its text in other languages, and what the site may claim
- `.claude/rules/site-ui.md`: the main site's look, sections and accessibility
- `.claude/rules/seo.md`: the layout's head: titles, canonical URLs, fonts, social cards and structured data
- `.claude/rules/contact.md`: the contact form and its endpoint: validation, spam defence, Mailgun and settings
- `.claude/rules/cv.md`: the CV page, its PDF, the social images and the build checks
- `.claude/rules/fantasy-data.md`: fantasy mode's data: what the sheet invents and what it reads, the real things, the social image and the icons
- `.claude/rules/fantasy-pages.md`: fantasy mode's pages: the layout and tabs, the look, the island and its tooltips, the Guild invite panel
- `.claude/rules/translations.md`: the site in other languages: the text files, the language switch, the way back and the checks
- `.claude/rules/testing.md`: tests

The specs are listed in `docs/superpowers/specs/README.md`, under the names the code and these rules cite them by.

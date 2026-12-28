# oleksandr-usenko.com

My personal site, live at **[oleksandr-usenko.com](https://oleksandr-usenko.com)** in English, Spanish and Ukrainian. I'm Oleksandr Usenko, and this repo is also a work sample: I built it with Claude Code, from written specs ([how](#how-it-was-built)).

[![The site's home page card: my name, headline and availability](public/og/home.png)](https://oleksandr-usenko.com)

| Page | What it is |
| --- | --- |
| [`/`](https://oleksandr-usenko.com) | The main site: portfolio, experience, skills and a contact form |
| [`/cv`](https://oleksandr-usenko.com/cv) | My CV, also as a [PDF](https://oleksandr-usenko.com/oleksandr-usenko-cv.pdf) |
| [`/fantasy`](https://oleksandr-usenko.com/fantasy) | Me as a character in an MMO, just for fun |

## Where to look first

- **Every CV fact lives in one file.** [`src/data/cv.ts`](src/data/cv.ts) feeds the home pages, the CV pages, the PDFs and the social images. A [Zod schema](src/data/schema.ts) stops the build on a fact in the wrong shape, and CI fails if a committed PDF no longer matches the data.
- **Speed has budgets, and CI enforces them.** It fails if a home or CV page loads more than 10 KB of uncompressed JavaScript, can't reach 95 in every Lighthouse category, or takes over 1.5 s to show its largest content in any of Lighthouse's three mobile runs. [ADR 3](docs/adr/0003-hydrate-after-first-paint.md) follows one of the character sheet's budgets, which failed at random, down to a microsecond in Chrome's trace.
- **React only where the page needs state.** The character sheet's item tooltips are the only [React island](src/components/fantasy/ItemSheet.tsx), with their state in a [plain reducer](src/components/fantasy/sheet-state.ts). [ADR 2](docs/adr/0002-one-react-island.md) says why the rest is HTML, CSS and small scripts.
- **Accessibility is tested.** The pages' end-to-end tests run axe's WCAG A and AA checks, and the sheet works by keyboard and by touch. The contact form works without JavaScript.
- **Translations can't go stale quietly.** The repo keeps the English each translation was made from, so when the English changes, a test fails and says to read the translation again.

## Stack

Astro 7, React 19, TypeScript (strict) and Zod, with hand-written CSS. Vitest, Playwright, axe and Lighthouse CI for the checks. Static pages on Vercel, plus one function that sends the contact form through Mailgun.

## How it was built

I built this with [Claude Code](https://claude.com/claude-code), working from written specs. I set the goals, chose the design from several mockups, supplied and corrected the facts, and approved the specs and each release. Claude wrote the code, and its commits say so. The project's rules call for a separate AI review of every task.

The process is in the repo too:

- [Specs](docs/superpowers/specs/README.md): what the site should do, and the calls made along the way
- [Decision records](docs/adr): the choices with lasting consequences
- [`CLAUDE.md`](CLAUDE.md) and [`.claude/rules/`](.claude/rules): the rules Claude works under, with [a test](tests/unit/project-rules.test.ts) that each one loads for the files it names
- [CI](.github/workflows/ci.yml): type check, unit and end-to-end tests, build checks and Lighthouse on every push

## Run it locally

You need Node 26 and pnpm 8.15.4.

```sh
pnpm install
pnpm exec playwright install chromium   # for the end-to-end tests and the PDFs
cp .env.example .env                    # dummy values: the contact form logs instead of sending
pnpm dev                                # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `pnpm check` | Type check |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` | End-to-end tests, on their own dev server (stop `pnpm dev` first) |
| `pnpm build && pnpm check:build` | Build, then check its budgets and links |
| `pnpm build && pnpm lhci` | Lighthouse budgets |
| `pnpm build && pnpm assets` | Render the PDFs and social images |

## Contact

The quickest way to reach me is [the form on the site](https://oleksandr-usenko.com/#contact). The top of the [home page](https://oleksandr-usenko.com) says whether I'm available.

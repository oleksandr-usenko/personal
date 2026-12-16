# Personal site, phase 1: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the main site (`/`), the CV page (`/cv`) with its generated PDF, and a working contact form on `oleksandr-usenko.com`. That is phase 1 of the spec.

**Architecture:** A static Astro 7 site. One on-demand route, `/api/contact`, runs as a Vercel function through `@astrojs/vercel`, and the `/contact/error` page renders on demand. All CV facts live in one Zod-validated TypeScript module that every page reads. A Playwright script renders `/cv` to an A4 PDF and `/og/home` to the social preview image. Both outputs are committed and kept current by a CI check. Phase 1 has no React: the contact form's enhancement is a small plain script.

**Tech Stack:** Astro 7.4, TypeScript 6, Zod (via `astro/zod`), Vitest 5, Playwright 1.65, axe-core, unpdf, Lighthouse CI, Mailgun HTTP API, Vercel (Hobby).

**Spec:** [docs/superpowers/specs/2026-12-16-personal-site-design.md](../specs/2026-12-16-personal-site-design.md), which the executor reads alongside this plan. Mockups: [docs/design/mockups/](../../design/mockups/). Use `site-armor-off.png` and `formal-directions.html` (direction C) for `/`, and `cv-swiss-grid.png` and `formal-directions.html` (direction A) for `/cv`.

## Global Constraints

- **Node:** Astro 7.4 needs Node `>=22.23.4`. Set `"engines": { "node": ">=22.23.4" }`, and put `24` in `.nvmrc`. If `node -v` is lower on the machine, stop and ask Oleksandr to upgrade. Don't install Node yourself.
- **Package manager:** pnpm 8.15.4 (`"packageManager": "pnpm@8.15.4"`).
- **Dependencies:** pin these exact versions. Each was released at least two weeks before 2026-12-16, the same rule Lessonberg follows. Any other dependency needs the same check.
  - **dependencies:** `astro@7.4.14`, `@astrojs/vercel@12.0.0`, `@astrojs/sitemap@3.7.7`
  - **devDependencies:** `typescript@6.0.3`, `@astrojs/check@0.9.12`, `vitest@5.1.2`, `@playwright/test@1.65.2`, `@axe-core/playwright@4.14.1`, `unpdf@2.2.3`, `@lhci/cli@0.16.1`, `tsx@4.23.15`, `@types/node@24.19.4`
  - **Later (Task 10 only, if Hobby includes Web Analytics):** `@vercel/analytics@2.0.1`
- **TypeScript 6, not 7:** `@astrojs/check` supports only `^5 || ^6`.
- **Zod:** import only from `astro/zod` (Zod 4). Use `z.email()`, not `z.string().email()`, and `z.strictObject` for every object in the CV schema.
- **Astro 7 compiler rules:** close every tag and nest elements validly; the Rust compiler errors on unclosed tags. `compressHTML` defaults to `'jsx'`, so whitespace between inline elements needs `{" "}`.
- **No phone number anywhere:** not in the data, pages, PDF, tests, fixtures or commit messages. Tests detect phone numbers with the pattern `PHONE_PATTERN = /(?:\+\d{1,3}[\s-]?)?(?:\d[\s-]?){9,}/` (export it from `tests/helpers/phone.ts`) and **never** contain the real number.
- **Never commit the source CV PDF.** Transcribe it, with the content verbatim except the phone number. The PDF stays on Oleksandr's machine.
- **No traction claims for Lessonberg:** no user counts, and no "used by" or "tutors use" phrasing.
- **Copy:** sentence case, with no all-caps labels and no text-transform to uppercase. Button and link labels are exactly "Write to me", "Download CV (PDF)" and "Send message". The success text is exactly "Message sent. I'll reply within a day or two."
- **Site (`/`) tokens:**
  - Colors: base `#22253A`, glow `#34305A`, surface `#2C3049`, text `#ECE6D8`, muted `#A9A6B8`, gold `#D9B45A`, available `#7BD88F`. Tier edges: core `#FF8A3D`, strong `#A970FF`, working `#4C9BFF`.
  - Fonts: Cormorant Garamond 600 for display, Karla 400/500/600 for body.
  - Dark only.
- **CV (`/cv`) tokens:** white `#FFFFFF`, ink `#000000`, grey `#6B6B6B`, red `#E30613`; font Hanken Grotesk 400/500/700/800.
- **Phase 1 hides fantasy mode:** no Formal/Fantasy switch, and no copy that mentions fantasy mode.
- **Site URL:** `https://oleksandr-usenko.com`. GitHub: `https://github.com/oleksandr-usenko`. LinkedIn: `https://linkedin.com/in/oleksandr-usenko`.

## Review Focus

These are the cases the spec implies but doesn't spell out. Each has a test in the task named in brackets.

1. **Header injection:** a name containing CR/LF must not reach the email headers; the subject is a single line. [Task 6: `strips line breaks from the subject`]
2. **Double submit:** a double-click on "Send message" sends exactly one request. [Task 7: `double click sends one request`]
3. **Non-JSON server failure:** if the function crashes and returns HTML with a 500 (for example, missing env vars), the enhanced form shows the generic error with the email address. It must not hang or show raw HTML. [Task 7: `server crash shows the generic error`]
4. **Narrow phones:** at 320 px wide, `/` and `/cv` must not scroll horizontally. [Tasks 4 and 8: `no horizontal overflow at 320px`]
5. **Non-Latin input:** Cyrillic names and emoji in messages are accepted, and length limits count characters. [Task 6: `accepts Cyrillic names and emoji`]

---

## File structure

```
astro.config.ts            site URL, adapter, sitemap, fonts, env schema
package.json, .nvmrc, tsconfig.json, vitest.config.ts, playwright.config.ts, lighthouserc.json, .env.example
src/data/schema.ts         Zod schema and the Cv type
src/data/cv.ts             the CV data; exports the parsed `cv`
src/lib/site.ts            SITE_URL, canonicalUrl(), personJsonLd()
src/lib/format.ts          formatPeriod(), availabilityLine(), tierLabel()
src/lib/contact/validate.ts     form validation
src/lib/contact/rate-limit.ts   in-memory per-IP limiter
src/lib/contact/mailgun.ts      Mailgun HTTP sender
src/lib/contact/handler.ts      request → Response, all contact behavior
src/pages/api/contact.ts        on-demand route: wires env and dependencies to the handler
src/pages/index.astro, cv.astro, contact/sent.astro, contact/error.astro, og/home.astro
src/layouts/BaseLayout.astro    head, SEO, skip link, fonts
src/components/site/*.astro     header, footer, hero, portrait, skill tags, sections, contact
src/components/ObfuscatedEmail.astro
src/scripts/email-link.ts, contact-form.ts    client enhancement (no framework)
src/styles/site.css, cv.css, cv-print.css
scripts/render-assets.ts        /cv → PDF, /og/home → PNG
scripts/check-pdf-current.ts    CI: committed PDF text == fresh PDF text
public/oleksandr-usenko-cv.pdf, public/og/home.png   generated, committed
tests/helpers/phone.ts, tests/unit/*.test.ts, tests/e2e/*.spec.ts
docs/adr/0001-astro-with-react-islands.md, docs/runbooks/launch.md
.github/workflows/ci.yml
```

---

### Task 1: Scaffold the Astro project

**Files:**
- Create: `package.json`, `.nvmrc`, `astro.config.ts`, `tsconfig.json`, `vitest.config.ts`, `.env.example`, `src/lib/site.ts`, `src/pages/index.astro` (temporary), `tests/unit/site.test.ts`, `docs/adr/0001-astro-with-react-islands.md`
- Modify: `.gitignore`

**Interfaces:**
- Produces: `SITE_URL = 'https://oleksandr-usenko.com'` and `canonicalUrl(path: string): string` from `src/lib/site.ts`. Scripts: `pnpm dev`, `pnpm build`, `pnpm check` (`astro check`), `pnpm test` (`vitest run`). Tasks 3 and 8 add `test:e2e`, `assets` and `check:pdf`.

- [ ] **Step 1: Check Node.** Run `node -v`. If it prints lower than `v22.23.4`, stop and ask Oleksandr to upgrade Node; don't continue.
- [ ] **Step 2: Write the failing test** `tests/unit/site.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { SITE_URL, canonicalUrl } from '../../src/lib/site';

describe('canonicalUrl', () => {
  it('joins the site URL and a path, without a trailing slash except at the root', () => {
    expect(SITE_URL).toBe('https://oleksandr-usenko.com');
    expect(canonicalUrl('/')).toBe('https://oleksandr-usenko.com/');
    expect(canonicalUrl('/cv')).toBe('https://oleksandr-usenko.com/cv');
    expect(canonicalUrl('/cv/')).toBe('https://oleksandr-usenko.com/cv');
  });
});
```

- [ ] **Step 3: Create the project files.**
  - `package.json`: the pinned versions from Global Constraints, `"type": "module"`, plus `engines` and `packageManager`.
  - `tsconfig.json`: extends `astro/tsconfigs/strict`.
  - `vitest.config.ts`: `getViteConfig({ test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' } })` from `astro/config`.
  - `astro.config.ts`:
    - `site: SITE_URL`
    - `trailingSlash: 'never'`. Page URLs are `/cv`, `/contact/sent` and so on; the canonical URL, the sitemap and every internal link use that form. Task 8's `check:build` verifies this.
    - `adapter: vercel()`
    - `integrations: [sitemap({ filter: (page) => !page.includes('/og/') && !page.includes('/contact/') })]`
    - `devToolbar: { enabled: false }`
    - `fonts`: three Fontsource fonts with `subsets: ['latin']` and `styles: ['normal']`: `--font-display` Cormorant Garamond `[600]`, `--font-body` Karla `[400, 500, 600]`, `--font-cv` Hanken Grotesk `[400, 500, 700, 800]`.
  - `.gitignore`: add `node_modules/`, `dist/`, `.vercel/`, `.astro/`, `.tmp/`, `.env`, `test-results/`, `playwright-report/`, `.lighthouseci/`.
- [ ] **Step 4: Implement** `src/lib/site.ts`. Add a temporary `src/pages/index.astro` that renders "Oleksandr Usenko".
- [ ] **Step 5: Run** `pnpm install && pnpm test && pnpm check && pnpm build`. Expected: the test passes, `astro check` reports 0 errors, and the build succeeds.
- [ ] **Step 6: Record where the static output lands.** Run `ls .vercel/output/static/index.html`. If it's somewhere else, use the real directory as `STATIC_DIR` in Tasks 8 and 9 and note it in the ADR.
- [ ] **Step 7: Write the ADR** `docs/adr/0001-astro-with-react-islands.md`, using the usual Context / Decision / Consequences structure. Take it from spec §9. Phase 1 has no React; React arrives with fantasy mode.
- [ ] **Step 8: Commit.** Run `git add -A && git commit -m "chore: scaffold Astro site"`.

---

### Task 2: CV data and schema

**Files:**
- Create: `src/data/schema.ts`, `src/data/cv.ts`, `src/lib/format.ts`, `tests/helpers/phone.ts`, `tests/unit/cv-data.test.ts`, `tests/unit/format.test.ts`

**Interfaces:**
- Produces from `src/data/schema.ts`:
  - `cvSchema`
  - `type Cv = z.infer<typeof cvSchema>`
  - `type Tier = 'core' | 'strong' | 'working'`
- Produces from `src/data/cv.ts`: `export const cv: Cv`, which calls `cvSchema.parse(...)`, so invalid data fails the build.
- Produces from `src/lib/format.ts`:
  - `formatPeriod(start: string, end: string | 'present'): string`
  - `availabilityLine(cv: Cv): string`
  - `tierLabel(tier: Tier): string`
- Schema shape. Every object is `z.strictObject`, so an unknown key such as `phone` fails:
  - `identity`:
    - `name`, `role`, `stackLine`, `headline`, `summary`, `workAuthorization`, `email` (`z.email()`)
    - `location`: `city`, `country`, `countryCode`, `timezone`, `remoteNote`
    - `availability`: `status: z.enum(['available-now','open','not-looking'])`, `openTo: z.array(z.enum(['full-time','b2b-contract'])).min(1)`
    - `links`: `linkedin`, `github`, `website` (all `z.url()`)
  - `proofs`: an array of exactly 3 items, each `{ id, value, label }`.
  - `experience`: an array of `{ id, company, companyNote?, title, start: /^\d{4}-\d{2}$/, end: same | 'present', location, stack: string[], bullets: string[] }`, newest first.
  - `projects`: an array of `{ id, name, url?, role, status, stack: string[], problem, built, outcome, cvBullets: string[], showOnCv: boolean }`.
  - `skillTags`: an array of `{ name, tier }`.
  - `skillGroups`: an array of `{ label, items: string[] }`.
  - `education`: an array of `{ degree, institution, year }`.
  - `languages`: an array of `{ name, level }`.

- [ ] **Step 1: Write the failing tests** `tests/unit/cv-data.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { cvSchema } from '../../src/data/schema';
import { cv } from '../../src/data/cv';
import { PHONE_PATTERN } from '../helpers/phone';

describe('cv data', () => {
  it('parses', () => expect(cvSchema.parse(cv)).toEqual(cv));
  it('rejects a phone field', () => {
    const withPhone = { ...cv, identity: { ...cv.identity, phone: 'x' } };
    expect(cvSchema.safeParse(withPhone).success).toBe(false);
  });
  it('contains nothing that looks like a phone number', () => {
    expect(JSON.stringify(cv)).not.toMatch(PHONE_PATTERN);
  });
  it('lists experience newest first', () => {
    expect(cv.experience.map((e) => e.company)).toEqual(['CTAIMA', 'Datacave AG', 'Cleveroad', 'Computools']);
  });
  it('has unique ids', () => {
    const ids = [...cv.experience, ...cv.projects, ...cv.proofs].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('makes no traction claims for Lessonberg', () => {
    const lb = cv.projects.find((p) => p.id === 'lessonberg')!;
    expect(JSON.stringify(lb)).not.toMatch(/\busers?\b|used by|tutors use|customers?/i);
  });
  it('puts Apunterra and Lessonberg first', () => {
    expect(cv.projects.slice(0, 2).map((p) => p.id)).toEqual(['apunterra', 'lessonberg']);
  });
});
```

  Then `tests/unit/format.test.ts`:

```ts
expect(formatPeriod('2025-10', '2026-10')).toBe('Oct 2025 – Oct 2026');
expect(formatPeriod('2018-08', 'present')).toBe('Aug 2018 – present');
expect(availabilityLine(cv)).toBe('Available now for full-time roles and B2B contracts, from Valencia (CET)');
expect(tierLabel('core')).toBe('core skill');
expect(tierLabel('strong')).toBe('strong skill');
expect(tierLabel('working')).toBe('working knowledge');
```

  Also write `tests/helpers/phone.ts`, exporting `PHONE_PATTERN` from Global Constraints.
- [ ] **Step 2: Run** `pnpm test`. Expected: FAIL, because the modules don't exist yet.
- [ ] **Step 3: Implement** `schema.ts` and `format.ts`, then write `cv.ts` by transcribing the source CV PDF (path in Global Constraints). Add these values from the spec:
  - `headline`: "Senior frontend engineer. Ten years owning the architecture of B2B products, and I ship whole products on my own." This is still to be confirmed by Oleksandr; that's a go-live gate in Task 10.
  - `links.website`: the site URL.
  - `companyNote: 'Acteamo'` on Datacave AG.
  - `proofs`:
    - `{ id: 'vite-build', value: '43 s to 2.6 s', label: 'Build time after I moved Acteamo from Webpack to Vite' }`
    - `{ id: 'rewrites', value: '2 rewrites', label: 'AngularJS to Vue 2, then Vue 2 to Vue 3, both led and designed by me' }`
    - `{ id: 'solo-codebases', value: '3 codebases', label: 'Web, mobile and Go backend for Apunterra, built alone' }`
  - `skillTags`:
    - core: React, TypeScript, Vue 3
    - strong: TanStack, Vite, Frontend architecture, Performance
    - working: React Native, Go, Accessibility
  - `projects`:
    - **apunterra:** copy from the CV, plus the status "Closed beta. The mobile app went to App Store review on 16 December 2026."
    - **lessonberg:** a homework generator for language tutors. AI-generated exercises with answer checking; a Vue 3 web app and a Hono API in a TypeScript monorepo; four interface languages; GDPR records of processing and a DPIA. Solo developer; status "Live and free to use". `url: 'https://lessonberg.com'` (its landing page, per Lessonberg's own config). `showOnCv: true`.
    - The Acteamo rewrites and the CTAIMA Inspections and Incidents module as `showOnCv: false` case studies, drafted from the CV bullets.
  - Case-study `problem`/`built`/`outcome` copy is drafted from the CV for Oleksandr to edit.
- [ ] **Step 4: Run** `pnpm test && pnpm check`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat: CV data with schema"`.

---

### Task 3: Base layout, SEO and the e2e harness

**Files:**
- Create: `src/layouts/BaseLayout.astro`, `src/styles/site.css`, `src/components/site/SiteHeader.astro`, `src/components/site/SiteFooter.astro`, `src/components/ObfuscatedEmail.astro`, `src/scripts/email-link.ts`, `playwright.config.ts`, `tests/e2e/seo.spec.ts`, `tests/unit/json-ld.test.ts`
- Modify:
  - `src/lib/site.ts` (add `personJsonLd`)
  - `package.json` (add `"test:e2e": "playwright test"`)
  - `src/pages/index.astro`: use `BaseLayout` with `theme="site"`, `path="/"` and `jsonLd={personJsonLd(cv)}`. The page content is a placeholder `h1` "Oleksandr Usenko" until Task 4.

Composition: with `theme="site"`, `BaseLayout` renders the skip link, then `SiteHeader`, then `<main id="main">` around the page's slot, then `SiteFooter`. With `theme="cv"`, it renders the skip link and `<main id="main">` only, because `/cv` has its own top bar (Task 8).

**Interfaces:**
- Consumes: `cv`, `canonicalUrl`, `SITE_URL`.
- Produces:
  - `BaseLayout` props: `{ title: string; description: string; path: string; ogImage?: string /* default '/og/home.png' */; noindex?: boolean; jsonLd?: object; theme: 'site' | 'cv' }`. The `site` theme loads `site.css` and the display and body fonts, preloading `--font-display`. The `cv` theme loads only `--font-cv`, preloaded.
  - `personJsonLd(cv: Cv): object`
  - `<ObfuscatedEmail email={string} />`
  - `playwright.config.ts`, with `webServer: { command: 'pnpm astro dev --port 4321', url: 'http://localhost:4321', reuseExistingServer: !process.env.CI, env: E2E_ENV }`. `E2E_ENV` is `{ MAILGUN_API_KEY: 'test', MAILGUN_DOMAIN: 'mg.example.test', MAILGUN_REGION: 'eu', CONTACT_TO_EMAIL: 'to@example.test', CONTACT_FROM_EMAIL: 'Site contact <contact@mg.example.test>', CONTACT_DRY_RUN: 'true', CONTACT_RATE_LIMIT: '1000' }`. Only Chromium.

- [ ] **Step 1: Write the failing tests.**

  `tests/unit/json-ld.test.ts`: `personJsonLd(cv)` has:
  - `@type: 'Person'`, `name: 'Oleksandr Usenko'`, `jobTitle: 'Senior Frontend Engineer'`, `url: 'https://oleksandr-usenko.com'`
  - `address: { '@type': 'PostalAddress', addressLocality: 'Valencia', addressCountry: 'ES' }`
  - `sameAs` containing the LinkedIn and GitHub URLs
  - `knowsLanguage: ['en', 'es', 'uk', 'ru']`
  - and **no** `email` or `telephone` keys.

  `tests/e2e/seo.spec.ts`, for `/`:
  - `<title>` is "Oleksandr Usenko, senior frontend engineer"
  - `link[rel=canonical]` is `https://oleksandr-usenko.com/`
  - `meta[property="og:image"]` ends with `/og/home.png`
  - one `script[type="application/ld+json"]` parses to a Person
  - a "Skip to content" link exists, and focusing it moves focus to `main`
  - the raw HTML (`await (await request.get('/')).text()`) does **not** contain `olexandr.usenko@gmail.com`, while the rendered page has a `a[href="mailto:olexandr.usenko@gmail.com"]` after the script runs.
- [ ] **Step 2: Run** `pnpm test && pnpm test:e2e`. Expected: FAIL.
- [ ] **Step 3: Implement the files.**
  - `ObfuscatedEmail` renders `<a data-user=… data-domain=…>user [at] domain</a>` with no `href`. `email-link.ts` turns each one into a real `mailto:` link with the plain address as its text.
  - The header has anchor links Projects, Experience, Skills and Contact, plus a link "CV" to `/cv`. There is no fantasy switch.
  - The footer has: the email, LinkedIn, GitHub, the CV link, and "© 2026 Oleksandr Usenko".
  - `site.css` holds the site tokens from Global Constraints as custom properties, a radial glow background, visible focus styles (2 px gold outline), and `prefers-reduced-motion` handling.
  - Install the Playwright browser: `pnpm exec playwright install chromium`.
- [ ] **Step 4: Run** `pnpm test && pnpm test:e2e`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat: base layout, SEO and e2e harness"`.

---

### Task 4: Home page hero

**Files:**
- Create: `src/components/site/Hero.astro`, `src/components/site/Portrait.astro`, `src/components/site/SkillTags.astro`, `tests/e2e/home-hero.spec.ts`
- Modify: `src/pages/index.astro` (replace the placeholder `h1` with `<Hero />`)

**Interfaces:**
- Consumes: `cv`, `availabilityLine`, `tierLabel`, `BaseLayout`.
- Produces: `Portrait` renders the photo from `src/assets/portrait.{jpg,png,webp}` through `astro:assets` `<Image>` (340 px source, 170 px displayed) if that file exists. Detect it with `import.meta.glob(..., { eager: true })`. Otherwise it renders a monogram "OU" in the gold ring.

Layout follows mockup C: a portrait column beside the name, then headline, availability, the two buttons, then the skill tags and legend.

- [ ] **Step 1: Write the failing test** `tests/e2e/home-hero.spec.ts`:
  - `h1` has the text "Oleksandr Usenko".
  - The headline text equals `cv.identity.headline`.
  - The availability text is "Available now for full-time roles and B2B contracts, from Valencia (CET)".
  - The link "Write to me" has `href="#contact"`.
  - The link "Download CV (PDF)" has `href="/oleksandr-usenko-cv.pdf"` and `download="Oleksandr_Usenko_CV.pdf"`.
  - With no portrait file in the repo, the monogram "OU" is visible.
  - Every skill tag's accessible name includes its tier label. For example, `getByRole('listitem', { name: /React, core skill/ })` works, or assert on text content including the visually hidden span.
  - The legend text starts with "Edge color shows depth of experience" and names the three tiers.
  - The page doesn't contain the word "fantasy" (case-insensitive).
  - **`no horizontal overflow at 320px`:** with the viewport at 320×640, `document.documentElement.scrollWidth <= 320`.
  - axe (`new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa'])`) reports 0 violations.
- [ ] **Step 2: Run** `pnpm test:e2e tests/e2e/home-hero.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `Hero`, `Portrait` and `SkillTags`. Each tag is a list item with a 3 px left border in its tier color and a visually hidden `, {tierLabel}`. The legend shows three small swatches labeled "core", "strong" and "working", so color isn't the only carrier of meaning (WCAG 1.4.1).
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat: home hero with portrait fallback and skill tags"`.

---

### Task 5: Home page sections

**Files:**
- Create: `src/components/site/ProjectsSection.astro`, `ExperienceSection.astro`, `SkillsSection.astro`, `tests/e2e/home-sections.spec.ts`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `cv`, `formatPeriod`.
- Produces: sections with ids `projects`, `experience` and `skills`. These match the header anchors from Task 3. Task 7 adds `contact`.

- [ ] **Step 1: Write the failing test** `tests/e2e/home-sections.spec.ts`:
  - Every header anchor scrolls to an existing element with that id.
  - The first two project headings are "Apunterra" and "Lessonberg".
  - Each project shows its stack, and its problem, built and outcome text.
  - The experience headings are in the order CTAIMA, Datacave AG, Cleveroad, Computools, and each shows its formatted period, for example "Oct 2025 – Oct 2026".
  - Every proof value ("43 s to 2.6 s", "2 rewrites", "3 codebases") appears on the page.
  - The skills section shows every `skillGroups` label, the spoken languages with their levels, and the education degree.
  - Headings don't skip a level: collect `h1, h2, h3` in document order and assert each level is at most one deeper than the previous one.
  - axe reports 0 violations.
- [ ] **Step 2: Run** `pnpm test:e2e tests/e2e/home-sections.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the sections in the order the spec gives (§5): projects as case studies, not a gallery cards grid; then experience with the proof numbers in place; then skills, languages and education.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat: projects, experience and skills sections"`.

---

### Task 6: Contact backend

**Files:**
- Create: `src/lib/contact/validate.ts`, `rate-limit.ts`, `mailgun.ts`, `handler.ts`, `src/pages/api/contact.ts`, `tests/unit/contact-validate.test.ts`, `tests/unit/contact-rate-limit.test.ts`, `tests/unit/contact-mailgun.test.ts`, `tests/unit/contact-handler.test.ts`
- Modify: `astro.config.ts` (env schema), `.env.example`

**Interfaces:**
- `validate.ts`:
  - `type ContactTopic = 'full-time' | 'b2b-contract' | 'other'`
  - `interface ContactMessage { name: string; email: string; topic: ContactTopic; message: string }`
  - `type FieldErrors = Partial<Record<keyof ContactMessage, string>>`
  - `validateContact(fields: Record<string, string>): { ok: true; data: ContactMessage } | { ok: false; errors: FieldErrors }`
  - `TOPIC_LABELS: Record<ContactTopic, string>` = `{ 'full-time': 'Full-time role', 'b2b-contract': 'B2B contract', other: 'Something else' }`
- `rate-limit.ts`: `createRateLimiter(opts: { limit: number; windowMs: number; maxKeys?: number; now?: () => number }): { hit(key: string): boolean; size(): number }`. `hit` returns `true` when allowed. `maxKeys` defaults to 10 000; past that, the oldest keys are dropped.
- `mailgun.ts`:
  - `interface MailgunSettings { apiKey: string; domain: string; region: 'eu' | 'us' }`
  - `interface OutgoingEmail { from: string; to: string; replyTo: string; subject: string; text: string }`
  - `sendViaMailgun(email: OutgoingEmail, settings: MailgunSettings, fetchFn?: typeof fetch, timeoutMs?: number /* 10_000 */): Promise<void>`
  - It follows Lessonberg's `apps/api/src/mail.ts`:
    - host `https://api.eu.mailgun.net` or `https://api.mailgun.net`
    - `POST /v3/{domain}/messages`
    - `authorization: Basic base64("api:" + apiKey)`
    - a `URLSearchParams` body with `from`, `to`, `subject`, `text`, `h:Reply-To` and `o:tracking=no`
    - `AbortSignal.timeout(timeoutMs)`
    - it throws `Error('Mailgun refused the email: HTTP {status} {first 300 chars}')` when the response isn't OK.
- `handler.ts`:
  - `interface ContactDeps { send(email: OutgoingEmail): Promise<void>; limiter: { hit(key: string): boolean }; to: string; from: string; log: (message: string) => void }`
  - `handleContact(request: Request, clientIp: string, deps: ContactDeps): Promise<Response>`
- Route `src/pages/api/contact.ts`:
  - `export const prerender = false; export const POST = (async ({ request, clientAddress }) => …) satisfies APIRoute`
  - Get the IP from `clientAddress` inside a `try`, because it throws when unavailable. Fall back to the first `x-forwarded-for` entry, then to `'unknown'`.
  - Create the limiter once per module with `limit: CONTACT_RATE_LIMIT` and `windowMs: 600_000`. On Vercel, each function instance has its own memory, so the limiter is best-effort; the honeypot is the main spam defence. Say so in a comment.
  - When `CONTACT_DRY_RUN` is true, `send` only logs "Dry run: contact message not sent".
- Env schema (`astro:env`). All are `context: 'server'`:
  - `MAILGUN_API_KEY`: string, secret
  - `MAILGUN_DOMAIN`: string
  - `MAILGUN_REGION`: enum `['eu','us']`, default `'eu'`
  - `CONTACT_TO_EMAIL`: string
  - `CONTACT_FROM_EMAIL`: string
  - `CONTACT_DRY_RUN`: boolean, default `false`
  - `CONTACT_RATE_LIMIT`: number, default `5`

Handler behavior, in this order:
1. If `limiter.hit(clientIp)` returns false: 429, error `rate_limited`.
2. If the honeypot field `website` is non-empty: behave as success, and don't send.
3. If validation fails: 422, error `invalid`, with `fields`.
4. Send. If it throws: log the error and return 502, error `send_failed`.
5. Success.

Both response forms:
- If the `Accept` header includes `application/json`, respond with JSON: `{ ok: true }`, or `{ ok: false, error, fields? }`.
- Otherwise, respond with a 303 redirect: `/contact/sent` on success, or `/contact/error?reason={error}` on failure.

A body that isn't form data is `invalid`.

The email:
- subject: `Site contact ({TOPIC_LABELS[topic]}): {name}`, with every `\r` and `\n` replaced by a space
- `replyTo`: the visitor's email
- text: name, email, topic label, a blank line, then the message.

Validation rules and exact error copy. Fields are trimmed, and lengths count code points with `[...s].length`:
- name: 1–100 characters, otherwise "Enter your name."
- email: `z.email()`, at most 254 characters, otherwise "Enter an email address I can reply to."
- topic: one of the three values, otherwise "Choose what this is about."
- message: under 10 characters → "Write a few words about what you need (at least 10 characters)."; over 5000 → "Keep the message under 5,000 characters, or email me directly."

- [ ] **Step 1: Write the failing tests.**
  - **validate:**
    - Valid input returns `ok` with trimmed data.
    - Each invalid field returns its exact error string.
    - **`accepts Cyrillic names and emoji`:** name "Олександр", and a message "Привіт 👋 let's talk about a role" is valid. A message of 5000 emoji is valid; 5001 is invalid.
  - **rate-limit:**
    - With limit 2 per 1000 ms, using a fake `now`: `hit('a')` returns true, true, then false. After 1000 ms it returns true again. `'b'` is independent.
    - **`bounded memory`:** after 20 000 distinct keys with `maxKeys: 10_000`, `size()` is at most 10 000.
  - **mailgun:**
    - With a fake `fetchFn`, check the EU URL `https://api.eu.mailgun.net/v3/mg.example.test/messages`, the Basic auth header, and the body fields, including `h:Reply-To` and `o:tracking=no`.
    - A 401 response rejects with a message starting "Mailgun refused the email: HTTP 401".
    - A `fetchFn` that never resolves, with `timeoutMs: 50`, rejects.
  - **handler:**
    - **form post success:** a 303 to `/contact/sent`, and `send` was called once with the replyTo set to the visitor's email.
    - **JSON success:** 200 with `{ ok: true }`.
    - **honeypot:** 303 to `/contact/sent`, and `send` is not called.
    - **invalid:** a JSON 422 with `fields.email`; the form version is a 303 to `/contact/error?reason=invalid`.
    - **rate limited:** 429 with `rate_limited`.
    - **send throws:** 502 with `send_failed`, and `log` is called.
    - **`strips line breaks from the subject`:** name `"Eve\r\nBcc: x@example.test"` gives a subject that contains no `\r` or `\n`.
- [ ] **Step 2: Run** `pnpm test`. Expected: FAIL.
- [ ] **Step 3: Implement** the four modules, the route and the env schema. In `.env.example`, list each variable with a dummy value and comments; for local development, `CONTACT_DRY_RUN=true`. Copy it to `.env`, which is gitignored, so local `pnpm build` and `pnpm dev` pass `astro:env` validation.
- [ ] **Step 4: Run** `pnpm test && pnpm check`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat: contact endpoint with Mailgun, honeypot and rate limit"`.

---

### Task 7: Contact form and result pages

**Files:**
- Create:
  - `src/components/site/ContactSection.astro`
  - `src/scripts/contact-form.ts`
  - `src/pages/contact/sent.astro`
  - `src/pages/contact/error.astro`, which renders on demand: `export const prerender = false`
  - `tests/e2e/contact.spec.ts`
- Modify: `src/pages/index.astro` (add `<ContactSection />` with `id="contact"`)

**Interfaces:**
- Consumes: the `POST /api/contact` contract from Task 6, `TOPIC_LABELS`, `ObfuscatedEmail`.

The form:
- `method="post" action="/api/contact"`.
- The fields have visible labels:
  - Name: `name`, required, `maxlength=100`.
  - Email: `email`, `type=email`, required.
  - "What is this about?": `topic`, radio buttons with the three labels, defaulting to "Full-time role".
  - Message: `message`, a required textarea, `minlength=10`, `maxlength=5000`.
- The honeypot `website` sits in a wrapper hidden from people and assistive tech (`aria-hidden="true"`, off-screen, `tabindex="-1"`, `autocomplete="off"`).
- The button is "Send message".
- Beside the form: "Or email me directly:" followed by `<ObfuscatedEmail>`.
- Under the form, the privacy note: "I use what you send only to reply to you. It reaches me by email and isn't stored anywhere else."

Enhancement (`contact-form.ts`):
- On submit, `preventDefault`, then `fetch` with `Accept: application/json` and the body as `FormData`.
- While sending, the button is disabled and reads "Sending…".
- A status region has `role="status"` and `aria-live="polite"`.
- Results:
  - **ok:** replace the form with "Message sent. I'll reply within a day or two."
  - **invalid:** set `aria-invalid` and an error message linked through `aria-describedby` on each listed field; focus the first invalid field.
  - **rate_limited:** "Too many messages from your connection in a short time. Wait ten minutes, or email me directly."
  - **send_failed:** "The mail service didn't accept your message. Please email me directly."
  - **network failure, or any non-JSON response:** "Something went wrong and your message wasn't sent. Please email me directly."
  - Every error message includes the email link.

Result pages:
- `/contact/sent` says the success text and links back to `/`.
- `/contact/error` shows the reason's message (same copy as above; an unknown reason gets the generic one), the email link, and "Back to the form" (`/#contact`).
- Both are `noindex`.

- [ ] **Step 1: Write the failing test** `tests/e2e/contact.spec.ts`:
  - **no-JS submit:** use `test.use({ javaScriptEnabled: false })`, fill in valid data, submit. The URL becomes `/contact/sent`, and the success text is visible.
  - **JS submit:** fill in valid data and submit. The success text replaces the form, and the URL is unchanged.
  - **invalid server response:** `page.route('/api/contact', …)` returns 422 `{ ok:false, error:'invalid', fields:{ email:'Enter an email address I can reply to.' } }`. The email field gets `aria-invalid="true"` and the message, and focus moves to it.
  - **`double click sends one request`:** count the requests with `page.route` (fulfill after a 300 ms delay), then `dblclick` the button. The count is 1.
  - **`server crash shows the generic error`:** the route fulfills with status 500 and body `<html>boom</html>`. The generic message is visible with a `mailto:` link, the raw HTML isn't shown, and the button is enabled again.
  - **error page:** `/contact/error?reason=rate_limited` shows the rate-limit copy; `/contact/error?reason=nonsense` shows the generic copy.
  - **honeypot field:** isn't reachable with Tab; after 10 Tabs from the name field, focus never lands on `[name=website]`.

  The JavaScript budget for `/` isn't checked here, because the dev server serves Vite's client and unbundled modules. Task 8's `check:build` checks it on the built output.
  - axe reports 0 violations on `/#contact`, `/contact/sent` and `/contact/error?reason=invalid`.
- [ ] **Step 2: Run** `pnpm test:e2e tests/e2e/contact.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the section, the script and the two pages.
- [ ] **Step 4: Run** `pnpm test:e2e`. Expected: all e2e tests PASS.
- [ ] **Step 5: Commit.** Run `git add -A && git commit -m "feat: contact form with progressive enhancement"`.

---

### Task 8: CV page, PDF and social image

**Files:**
- Create:
  - `src/pages/cv.astro`
  - `src/pages/og/home.astro`, `noindex`, 1200×630: the name, headline and availability line in the site style
  - `src/styles/cv.css`, `src/styles/cv-print.css`
  - `scripts/render-assets.ts`, `scripts/check-pdf-current.ts`, `scripts/check-build.ts`
  - `tests/e2e/cv.spec.ts`, `tests/unit/cv-pdf.test.ts`
- Generate and commit: `public/oleksandr-usenko-cv.pdf`, `public/og/home.png`
- Modify: `package.json`:
  - `"assets": "tsx scripts/render-assets.ts"`
  - `"check:pdf": "tsx scripts/check-pdf-current.ts"`
  - `"check:build": "tsx scripts/check-build.ts"`

**Interfaces:**
- Consumes: `cv`, `formatPeriod`, `availabilityLine`, `BaseLayout` (`theme="cv"`, `path="/cv"`).
- `render-assets.ts [--out <dir>]` (default `public`):
  - Reads `STATIC_DIR = '.vercel/output/static'` (or the directory recorded in Task 1).
  - Serves it with Playwright `page.route('http://assets.local/**', …)`, fulfilling from files, with no server process.
  - Renders `http://assets.local/cv` with `emulateMedia({ media: 'print' })` into `page.pdf({ format: 'A4', printBackground: true })`, saved to `{out}/oleksandr-usenko-cv.pdf`.
  - Screenshots `http://assets.local/og/home` at viewport 1200×630 to `{out}/og/home.png`.
  - Waits for `networkidle`, so the email script has decoded the address before printing.
- `check-build.ts` runs after `pnpm build`, on `STATIC_DIR`, and exits 1 with a message naming the failed check:
  - **JS budget:** for the built `/` and `/cv` HTML, sum the bytes of every inline `<script>` except `type="application/ld+json"`, every `<script src>` file, and the files those import, followed recursively through `import`/`from` specifiers. Each page totals at most 10 240 bytes.
  - **Sitemap:** the sitemap lists exactly `https://oleksandr-usenko.com/` and `https://oleksandr-usenko.com/cv`.
  - **Canonical:** the `link[rel=canonical]` in the built `/` and `/cv` equals `canonicalUrl('/')` and `canonicalUrl('/cv')`.
- `check-pdf-current.ts`: extracts text, with whitespace collapsed, from `public/oleksandr-usenko-cv.pdf` and `.tmp/assets/oleksandr-usenko-cv.pdf` using `unpdf` (`getDocumentProxy` + `extractText(..., { mergePages: true })`). It exits 1 with "public/oleksandr-usenko-cv.pdf is out of date: run pnpm build && pnpm assets, then commit it" if they differ.

Screen layout follows mockup A:
- A top bar with "Back to site" (`/`) and the buttons "Download CV (PDF)" and "Write to me" (`/#contact`).
- The huge name and the headline.
- The facts column: availability, open to, based in, main stack.
- The proof row.
- Then the sections Summary, Experience, Projects (`showOnCv` only), Skills (the `skillGroups`), Education, Languages. Headings sit in the left grid column and content on the right.

Print (`cv-print.css`, `@media print`):
- Hide the top bar, the buttons and the proof row.
- One column, in the order: name, role line, contact line (location and remote note, email, LinkedIn, website, work authorization, availability), Summary, Experience, Projects, Skills, Education, Languages.
- Hanken Grotesk at 10–11 pt body.
- `@page { size: A4; margin: 16mm 16mm; }`. No page break inside a role.

- [ ] **Step 1: Write the failing tests.**
  - `tests/e2e/cv.spec.ts`:
    - `h1` is "Oleksandr Usenko".
    - The "Download CV (PDF)" link points to `/oleksandr-usenko-cv.pdf`.
    - The sections appear in the order above.
    - Lessonberg appears and the two `showOnCv: false` projects don't.
    - The page doesn't contain the word "fantasy".
    - **`no horizontal overflow at 320px`.**
    - axe reports 0 violations.
  - `tests/unit/cv-pdf.test.ts`, reading `public/oleksandr-usenko-cv.pdf`:
    - `numPages` is 1 or 2.
    - Page 1's viewport is 595.28 × 841.89 within ±1 (A4).
    - Reading order: search the merged text for each of these in turn, each search starting just after the previous match, and every search must succeed: "Oleksandr Usenko", "Summary", "CTAIMA", "Datacave", "Cleveroad", "Computools", "Apunterra", "Skills", "Education", "Languages". The search has to be sequential because the first skill group is also called "Languages", so it appears before "Education".
    - The text contains `olexandr.usenko@gmail.com` and `oleksandr-usenko.com`.
    - The text doesn't match `PHONE_PATTERN`.
- [ ] **Step 2: Run** `pnpm test:e2e tests/e2e/cv.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the page, the styles, `og/home.astro` and both scripts.
- [ ] **Step 4: Generate the assets.** Run `pnpm build && pnpm exec playwright install chromium && pnpm assets`. Open both outputs and look at them. The PDF should be one column on A4 with no clipped text. The image should be the name and headline on the indigo and gold background.
- [ ] **Step 5: Run** `pnpm test && pnpm test:e2e && pnpm build && pnpm check:build && pnpm assets --out .tmp/assets && pnpm check:pdf`. Expected: all PASS, and both check scripts exit 0.
- [ ] **Step 6: Commit.** Run `git add -A && git commit -m "feat: CV page with generated PDF and social image"`.

---

### Task 9: Quality gates in CI

**Files:**
- Create: `lighthouserc.json`, `.github/workflows/ci.yml`
- Modify: `package.json` (`"lhci": "lhci autorun"`)

**Interfaces:**
- Consumes: every script from Tasks 1–8.

`lighthouserc.json`:
- `ci.collect`:
  - `staticDistDir` is the `STATIC_DIR` from Task 1.
  - Collect `/` and `/cv` only (list them explicitly so `/og/home` and `/contact/*` are skipped).
  - `numberOfRuns: 3`, default mobile settings.
- `ci.assert.assertions`:
  - `categories:performance`, `categories:accessibility`, `categories:best-practices` and `categories:seo`: each `['error', { minScore: 0.95 }]`
  - `largest-contentful-paint`: `['error', { maxNumericValue: 1500 }]`
  - `cumulative-layout-shift`: `['error', { maxNumericValue: 0.05 }]`
- `ci.upload.target`: `temporary-public-storage`.

`ci.yml` runs on push and pull requests, on `ubuntu-latest`:
1. Checkout.
2. `pnpm/action-setup` with version 8.15.4.
3. `actions/setup-node` with `node-version-file: .nvmrc` and the pnpm cache.
4. `pnpm install --frozen-lockfile`.
5. `pnpm check`.
6. `pnpm test`.
7. `pnpm build`, with the Task 3 `E2E_ENV` values as job env, because `astro:env` validates secrets at build.
8. `pnpm exec playwright install --with-deps chromium`.
9. `pnpm test:e2e`.
10. `pnpm check:build && pnpm assets --out .tmp/assets && pnpm check:pdf`.
11. `pnpm lhci`.

- [ ] **Step 1: Write the config and the workflow.**
- [ ] **Step 2: Run** `pnpm build && pnpm lhci` locally. Expected: all assertions pass. If performance falls short, fix the cause. Likely causes are an unpreloaded font, an unsized image, or render-blocking CSS. Never lower a threshold.
- [ ] **Step 3: Commit.** Run `git add -A && git commit -m "ci: typecheck, tests, PDF check and Lighthouse budgets"`. The workflow first runs once the repo is on GitHub (Task 10).

---

### Task 10: Launch

Most of this task is Oleksandr's own actions. Write the runbook, then go through it with him.

**Files:**
- Create: `docs/runbooks/launch.md`
- Modify: `src/layouts/BaseLayout.astro` (analytics, if step 6 says so)

- [ ] **Step 1: Write `docs/runbooks/launch.md`** with the steps below, as a checklist Oleksandr can follow.
- [ ] **Step 2: Before the first push (spec §15).**
  - Remove the local CV path from spec §4 and from this plan's Global Constraints.
  - Run `git log -p --all | grep -En '(\+[0-9]{1,3}[ -]?)?([0-9][ -]?){9,}'` and review every hit. Hits from dates and sizes are expected; there must be no phone number.
  - Re-read `docs/` for anything private.
  - Commit with `git commit -am "docs: prepare for public repo"`.
- [ ] **Step 3: Oleksandr creates the GitHub repo.** It's a public repo under his **personal** account (`oleksandr-usenko/personal-site`). Push only after he says so. Then check that CI is green.
- [ ] **Step 4: Oleksandr buys `oleksandr-usenko.com`.** In Vercel (his Hobby account): Add New Project, import the repo, framework Astro, Node 24.x. Set these env vars for production:
  - `MAILGUN_API_KEY`
  - `MAILGUN_DOMAIN=mg.oleksandr-usenko.com`
  - `MAILGUN_REGION=eu`
  - `CONTACT_TO_EMAIL=olexandr.usenko@gmail.com`
  - `CONTACT_FROM_EMAIL="Site contact <contact@mg.oleksandr-usenko.com>"`

  Then add the domain to the project, and add the DNS records Vercel shows at his registrar.
- [ ] **Step 5: Mailgun.** First, Oleksandr checks that his Mailgun plan allows a second sending domain next to Lessonberg's.
  - If it does: add the sending domain `mg.oleksandr-usenko.com` in the EU region, add the SPF, DKIM and MX records it shows, and wait for "Verified".
  - If it doesn't: stop and agree a new path with him before launch, either sending through Lessonberg's existing domain or a different provider. That changes `MAILGUN_DOMAIN` and `CONTACT_FROM_EMAIL`.
- [ ] **Step 6: Analytics.** In the Vercel project, check whether Web Analytics is available on Hobby.
  - If it is, enable it and add `@vercel/analytics@2.0.1` with its Astro component (`@vercel/analytics/astro`) in `BaseLayout`. Make `check:build` exclude `/_vercel/insights/script.js` from the JS budget, because it's served by Vercel and isn't in the build. Commit.
  - If it isn't, skip it and note that in the runbook.
- [ ] **Step 7: Production checks** on `https://oleksandr-usenko.com`:
  - Send a real message through the form. It arrives at his Gmail, and Reply-To is the visitor's address.
  - Submit with JavaScript off. You land on `/contact/sent`.
  - Download the PDF, open it, and confirm it's the current one.
  - Run PageSpeed Insights (mobile) on `/` and `/cv`. All four categories should be ≥ 95.
  - Paste the URL into LinkedIn's Post Inspector. The preview shows `og/home.png`.
  - `/sitemap-index.xml` lists `/` and `/cv` only.
- [ ] **Step 8: Go-live gate (spec §11).** Oleksandr confirms the headline and the skill tiers (or edits `src/data/cv.ts`). Then regenerate the assets if anything changed, commit, and push.

---
paths:
  - "src/pages/cv.astro"
  - "src/styles/cv.css"
  - "src/styles/cv-print.css"
  - "src/pages/og/**"
  - "scripts/**"
  - "public/oleksandr-usenko-cv.pdf"
  - "public/og/**"
  - "tests/e2e/cv.spec.ts"
  - "tests/unit/cv-pdf.test.ts"
  - "tests/unit/{og-image,png-text,pdf-text,js-budget,page-styles}.test.ts"
---

# The CV page, its PDF, the social images and the build checks

- `/cv` is the CV in the Swiss style (site spec §6, mockup A): white, black ink and one red, set in Hanken Grotesk. Its colors are the tokens in `cv.css`'s `:root`. The page imports `cv.css` and `cv-print.css` itself, never the main site's styles. It shows every role with every bullet, and only the projects with `showOnCv`.
- Its `h2`s are exactly Summary, Experience, Projects, Skills, Education and Languages, in that order (`cv.spec.ts` checks them). The facts column has no heading of its own.
- Printed (`cv-print.css`), the page is one column in reading order, because applicant tracking systems read a PDF's text in order: the name, a role line, a contact line, then the sections. The top bar and the facts column hide, and the contact line (`.print-only`) shows. A4, a 10 pt body, at most two pages, the same bullets as the screen.
- Printed, a project link's visually hidden "(opens in a new tab)" hides too (`.new-tab-note` in `cv-print.css`): an applicant tracking system would read it as part of the CV (`cv-pdf.test.ts`).
- Nothing printed may be wider than A4's text column: Chromium would shrink the whole PDF to fit, silently. A link stays on one line, and the contact line wraps after each bar. `cv.spec.ts` prints at 680 px and checks.
- The PDF and the social images are generated, never edited by hand: `pnpm build && pnpm assets` prints /cv to `public/oleksandr-usenko-cv.pdf` and screenshots each page of `SOCIAL_IMAGES` at 1200×630: /og/home to `public/og/home.png`, and the character sheet's /og/fantasy to `public/og/fantasy.png`. That list, in `social-images.ts`, is the one both scripts read, so a social image is rendered and checked like the others the moment it is on it. Commit them with the change that alters them. `render-assets.ts` serves the build from disk through Playwright, with no server, and waits for the network to go quiet (so the email script has run) and for the fonts.
- A render that loses a request or a font stops with an error (`render-assets.ts`), so a CV in a fallback font never gets written. `cv-pdf.test.ts` reads the committed PDF: one or two A4 pages set only in Hanken Grotesk (one glyph in a fallback font fails it), the sections in order, the email and the website, no phone number.
- Each social image carries its card's text inside the PNG (an iTXt chunk, `png-text.ts`), so `og-image.test.ts` fails when what a card says (the headline, the availability, the sheet's guild tag, class line or icon credit) changed and the image didn't. Pixels are never compared: they differ between machines.
- A card's text is its page's `innerText`, which keeps visually hidden words, so a card holds no visually hidden text: every word on it is one you can see.
- `pnpm check:assets` compares the committed PDF (its text and page count) and each social image (its text) with ones rendered into `.tmp/assets`, so CI fails on a stale file. Text is compared without whitespace (`pdf-text.ts`): lines can wrap differently on Linux, and a word broken at its hyphen reads "on- call". Each render embeds its own timestamp, so when nothing changed, restore the committed files rather than commit new ones.
- /og/home and /og/fantasy exist only to be screenshotted: each renders through the layout with `bare` (no header, footer or skip link) and `noindex`, stays out of the sitemap, and fills exactly 1200×630. /og/home shows the name, the headline and the availability line; /og/fantasy, in the sheet's theme, the name in Cinzel, the guild tag, the class line, the sixteen gear icons in frames of their rarity colors, the site's host, and the icons' credit, since an image can't link to the credits.
- `pnpm check:build` checks the build (site spec §10, with the plan's 10 240-byte figure): `/` and `/cv` each load at most 10 240 bytes of JavaScript (inline scripts except JSON-LD, script files, what an island hydrates with, and every file those import, including dynamic imports; `js-budget.ts`), neither loads any script file, since one would load before the first paint (ADR 3), the sitemap lists exactly the home page and the CV, and each names its own canonical URL. Every page at `/fantasy` or under it, found by walking the build rather than from a list, carries a robots meta with `noindex` and loads at most 30 720 bytes of its own JavaScript and 102 400 in all, gzipped file by file (`gzipBytes`): the framework runtime, which its own code leaves out, is every file the islands' renderer loads (`reachable`), and the rest, inline scripts included, is its own. Of all the built pages, only those allowed to opt in to the view transition, the home page and the fantasy ones, carry `@view-transition` in their styles (`page-styles.ts`), and each of them does; `/cv`'s styles carry no `.mode-switch`; and the reveal scripts `/` and `/fantasy` ship are run as built, through `reveal-harness.ts`. A page rendered on demand isn't in the static build, so only the end-to-end tests see its opt-in. `static-files.ts` resolves a URL to its built file the way Vercel does, for both scripts.

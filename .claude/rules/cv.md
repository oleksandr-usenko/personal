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
---

# The CV page, its PDF, the social image and the build checks

- `/cv` is the CV in the Swiss style (site spec §6, mockup A): white, black ink and one red, set in Hanken Grotesk. Its colors are the tokens in `cv.css`'s `:root`. The page imports `cv.css` and `cv-print.css` itself, never the main site's styles. It shows every role with every bullet, and only the projects with `showOnCv`.
- Its `h2`s are exactly Summary, Experience, Projects, Skills, Education and Languages, in that order (`cv.spec.ts` checks them). The facts column and the proof row have no heading of their own.
- Printed (`cv-print.css`), the page is one column in reading order, because applicant tracking systems read a PDF's text in order: the name, a role line, a contact line, then the sections. The top bar, the facts column and the proof row hide, and the contact line (`.print-only`) shows. A4, a 10 pt body, at most two pages, the same bullets as the screen.
- Nothing printed may be wider than A4's text column: Chromium would shrink the whole PDF to fit, silently. A link stays on one line, and the contact line wraps after each bar. `cv.spec.ts` prints at 680 px and checks.
- The PDF and the social image are generated, never edited by hand: `pnpm build && pnpm assets` prints /cv to `public/oleksandr-usenko-cv.pdf` and screenshots /og/home at 1200×630 to `public/og/home.png`. Commit them with the change that alters them. `render-assets.ts` serves the build from disk through Playwright, with no server, and waits for the network to go quiet (so the email script has run) and for the fonts.
- `pnpm check:pdf` compares the committed PDF's text with one rendered into `.tmp/assets`, so a CV change without a fresh PDF fails CI. It ignores whitespace (`pdf-text.ts`): lines can wrap differently on Linux, and a word broken at its hyphen reads "on- call". Each render embeds its own timestamp, so when the text is unchanged, restore the committed PDF rather than commit a new one. `cv-pdf.test.ts` reads the committed PDF: one or two A4 pages, the sections in order, the email and the website, no phone number.
- /og/home exists only to be screenshotted: it renders through the layout with `bare` (no header, footer or skip link) and `noindex`, stays out of the sitemap, and fills exactly 1200×630 with the name, the headline and the availability line.
- `pnpm check:build` checks the build (site spec §9): `/` and `/cv` each load at most 10 240 bytes of JavaScript (inline scripts except JSON-LD, script files, and every file those import), the sitemap lists exactly the home page and the CV, and each names its own canonical URL. `static-files.ts` resolves a URL to its built file the way Vercel does, for both scripts.

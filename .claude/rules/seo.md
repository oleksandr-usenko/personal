---
paths:
  - "src/layouts/**"
  - "src/lib/site.ts"
  - "astro.config.ts"
  - "tests/e2e/seo.spec.ts"
  - "tests/unit/{site,json-ld}.test.ts"
---

# The layout's head: titles, canonical URLs, social cards and structured data

- Every page renders through `BaseLayout.astro` with a `title`, a `description` and its `path`. The canonical URL is `canonicalUrl(path)` on `SITE_URL`. Addresses have no trailing slash (`trailingSlash: 'never'` in `astro.config.ts`); only the root keeps its `/`.
- The social image is an absolute URL to a 1200×630 PNG, `/og/home.png` unless a page passes its own.
- The layout links the SVG favicon, so a browser never asks for a missing `favicon.ico` (a console error Lighthouse counts).
- A page that shouldn't be found in search (the contact result pages, the social-image pages, the 404 page) passes `noindex`, and the sitemap's filter in `astro.config.ts` leaves its address out. A page that is only screenshotted also passes `bare`: no header, footer or skip link.
- The home page carries one JSON-LD `Person`, from `personJsonLd(cv)`: name, role, website, city and country, LinkedIn and GitHub, spoken languages, and the core and strong skill tags. Never an email or a telephone (`json-ld.test.ts`). The layout escapes `<` in it.
- The `theme-color` meta repeats the base color, and the CV's white, as literals: a meta tag can't read a CSS token.
- The skip link is the first thing Tab reaches, and it moves focus to `main#main`.

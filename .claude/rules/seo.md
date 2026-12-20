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
- The social image is an absolute URL to a 1200×630 PNG, `/og/home.png` unless a page passes its own. The fantasy pages pass theirs, `/og/fantasy.png`, through `FantasyLayout.astro`.
- The layout links the SVG favicon, so a browser never asks for a missing `favicon.ico` (a console error Lighthouse counts).
- A page that shouldn't be found in search (the contact result pages, the social-image pages, the 404 page, the fantasy pages through their layout) passes `noindex`, and the sitemap's filter in `astro.config.ts` leaves its address out. A page that is only screenshotted also passes `bare`: no header, footer or skip link.
- The home page carries one JSON-LD `Person`, from `personJsonLd(cv)`: name, role, website, city and country, LinkedIn and GitHub, spoken languages, and the core and strong skill tags. Never an email or a telephone (`json-ld.test.ts`). The layout escapes `<` in it.
- The `theme-color` meta repeats each theme's base color as a literal (the main site's base, the CV's white, the fantasy sheet's base): a meta tag can't read a CSS token.
- The skip link is the first thing Tab reaches, and it moves focus to `main#main`.
- `BaseLayout.astro` takes a `head` slot (the end of the head), a `header` slot (between the skip link and `main`) and a `footer` slot (the end of the body), which the fantasy layout fills. Only the main site's theme gets the site's own header and footer.

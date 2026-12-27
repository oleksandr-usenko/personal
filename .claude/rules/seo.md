---
paths:
  - "src/layouts/**"
  - "src/lib/{locales,site}.ts"
  - "astro.config.ts"
  - "tests/e2e/seo.spec.ts"
  - "tests/helpers/alternates.ts"
  - "tests/unit/{site,json-ld}.test.ts"
---

# The layout's head: titles, canonical URLs, social cards and structured data

- Every page renders through `BaseLayout.astro` with a `title`, a `description` and its `path`. The canonical URL is `canonicalUrl(path)` on `SITE_URL`. Addresses have no trailing slash (`trailingSlash: 'never'` in `astro.config.ts`); only the root keeps its `/`.
- A page that exists in several languages passes `alternates` (`home` or `cv`), and its head then names that page in each of them with `hreflang`, itself included, and English's as the `x-default`, all as canonical URLs (translations spec §8). The addresses come from `alternates()` in `locales.ts`: every language has a home page, and only one with a CV of its own a CV page. No other page names any (`seo.spec.ts`).
- Every page, whether search may find it or not, says its language in `<html lang>` and in `og:locale`, both from `LOCALE_INFO`.
- The sitemap lists every language's home page and CV page and nothing else. Its filter names what stays out, so a new page is in it until the filter says otherwise, and `pnpm check:build` fails on it.
- The social image is an absolute URL to a 1200×630 PNG, the one of the page's language (`LOCALE_INFO`) unless a page passes its own. The fantasy pages pass theirs, `/og/fantasy.png`, through `FantasyLayout.astro`.
- The layout links the SVG favicon, so a browser never asks for a missing `favicon.ico` (a console error Lighthouse counts).
- A page that shouldn't be found in search (the contact result pages, the social-image pages, the 404 page, the fantasy pages through their layout) passes `noindex`, and the sitemap's filter in `astro.config.ts` leaves its address out. A page that is only screenshotted also passes `bare`: no header, footer or skip link.
- Every home page carries one JSON-LD `Person`, from `personJsonLd(homeCvFor(locale), cv)`: the name as the data has it, with the page's own as `alternateName` where that is written in other letters, website, city and country, LinkedIn and GitHub, the role and the core and strong skill tags in the page's language, and the spoken languages as codes, which it looks up by their English names, never by translated ones. Never an email or a telephone (`json-ld.test.ts`). The layout escapes `<` in it.
- `site.ts` imports types only: `astro.config.ts` imports it, and a config must not load the CV data (`json-ld.test.ts`).
- The `theme-color` meta repeats each theme's base color as a literal (the main site's base, the CV's white, the fantasy sheet's base): a meta tag can't read a CSS token.
- The skip link is the first thing Tab reaches, and it moves focus to `main#main`.
- `BaseLayout.astro` takes a `head` slot (the end of the head), a `header` slot (between the skip link and `main`) and a `footer` slot (the end of the body), which the fantasy layout fills. Only the main site's theme gets the site's own header and footer.

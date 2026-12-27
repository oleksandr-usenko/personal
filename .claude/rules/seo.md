---
paths:
  - "src/layouts/**"
  - "src/lib/{locales,site}.ts"
  - "astro.config.ts"
  - "src/assets/fonts/**"
  - "src/styles/bar.css"
  - "tests/e2e/{seo,ukrainian}.spec.ts"
  - "tests/helpers/{alternates,fonts,woff2}.ts"
  - "tests/unit/{site,json-ld,uk-fonts}.test.ts"
---

# The layout's head: titles, canonical URLs, social cards, structured data and fonts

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
- The fonts are families in `astro.config.ts`, and a page loads those its layout names. The main site in English and Spanish is set in `--font-display` (Cormorant Garamond 600) and `--font-body` (Karla). A language says which it needs (`fonts` in `LOCALE_INFO`). The Ukrainian pages, `cyrillic`, get files of their own in place of the two, `--font-display-uk` (Cormorant Garamond 600 with its Cyrillic letters) and `--font-body-uk` (Fixel Text 400, 500 and 600, since Karla has no Cyrillic), so no other page's fonts change (translations spec §7); the layout points the stylesheets' two names at them on `<html>`, so no stylesheet knows of it. Each is one file a face with both alphabets, cut to a list of characters: one that is missing is drawn in another font, silently, so `uk-fonts.test.ts` holds every file to all that the text can show, to what a visitor may type, and to the size a preloaded font may have.
- `--font-switch` is ten letters of Karla 600, for the words "Formal" and "Fantasy" on a page whose body font isn't Karla. `bar.css` asks for it before the body font. Another word there means cutting the file again; the same test says so.
- A font file in `src/assets/fonts/` has its source, the source's SHA-256 and the commands that made it in a note above its family in `astro.config.ts`, and its license beside it. The site serves the file alone, so its own name table carries the copyright notice and the license's address too (`uk-fonts.test.ts`). Change the file by those commands, and the note with them.
- A visitor types into the form in the body font, so none of its ligatures may draw a sign in place of what was typed: Fixel's own turn a few words into a trident or a logo and "->" into an arrow, and the recipe takes those out (`ukrainian.spec.ts`).
- The Ukrainian families and `--font-switch` stay below `--font-body` in that list. Astro measures the fallback font of a name once, by the first family of that name, and preloads a file that two families name for the first of them only: placed above, a second Karla changes the English home page.

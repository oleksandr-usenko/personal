---
paths:
  - "src/lib/locales.ts"
  - "src/data/words*.ts"
  - "src/components/cv/**"
  - "tests/unit/{locales,no-literal-words}.test.ts"
---

# The site in other languages: the text files, the language switch, the way back and the checks

- `src/lib/locales.ts` lists the languages and each one's addresses, codes and file names. A part that every language renders takes its links from there (`LOCALE_INFO`, `sectionHref`) and never spells one out. English is first on the list and the default.
- The words a page uses, what only a screen reader says included, live in `words.<lang>.ts`, one file per language, all of the type `PageWords` in `words.ts`: a missing or extra word fails the type check. A component every language renders holds no words of its own (`no-literal-words.test.ts`, which a new section of the main site has to join). What is said about Oleksandr is in the CV data, not here.
- A part that shows words takes `locale` as a required prop and hands it on to the parts it renders. It has no default, because a part left without one would speak English on another language's page and nothing would notice. What exists in English only, the fantasy pages and the 404 page, passes `"en"`.
- A page file only names its language: it renders one shared component (`CvPage.astro` for `/cv`), which is the whole page: the layout, the theme's styles, and the address, title and description its `locale` gives. Only what Astro reads in the page file itself stays there, such as `prerender = false` on the contact error page.
- A sentence built from parts (a period, the availability line, "Portrait of …") is a function in the words file, written whole in each language, never put together from translated words: word order and endings differ (translations spec §5).
- Until Ukrainian's release nothing links to `/uk`, names it or lists it, and no page shows "UA" (translations spec §2). A test may name it only as a value the code must refuse.

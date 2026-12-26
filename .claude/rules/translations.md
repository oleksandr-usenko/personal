---
paths:
  - "src/lib/locales.ts"
  - "src/data/words*.ts"
  - "src/data/cv*.ts"
  - "src/components/{site,cv}/**"
  - "src/components/*.astro"
  - "src/pages/{index,cv,404}.astro"
  - "src/pages/contact/**"
  - "src/pages/og/home.astro"
  - "src/layouts/BaseLayout.astro"
  - "scripts/translation-*.ts"
  - "tests/unit/{locales,no-literal-words}.test.ts"
  - "tests/unit/{cv-text,translation-rows}.test.ts"
---

# The site in other languages: the text files, the language switch, the way back and the checks

- `src/lib/locales.ts` lists the languages and each one's addresses, codes and file names. A part that every language renders takes its links from there (`LOCALE_INFO`, `sectionHref`) and never spells one out. English is first on the list and the default.
- The words a page uses, what only a screen reader says included, live in `words.<lang>.ts`, one file per language, all of the type `PageWords` in `words.ts`: a missing or extra word fails the type check. A component every language renders holds no words of its own: every component but the fantasy ones and the covers is on the list of `no-literal-words.test.ts`, or among its exceptions with the reason. What is said about Oleksandr is in the CV data, not here.
- A page's words are plain text and go in as expressions, never with `set:html`: a "<" or an "&" in a translation must not become markup. The same test refuses it. The one exception is the JSON-LD in `BaseLayout.astro`, which is data in a script and not a word.
- What the CV data says in another language is that language's `cv.<lang>.ts`, a `CvText` (`cv-text.ts`), listed in `CV_TEXTS`. Roles and projects go by their id, bullets by their order, and each sentence stands beside the English one it was made from, word for word (`from`).
- The short labels are the skill tags, the skill groups' labels and items, the degree, the institution, the spoken languages and their levels, the city and the country. Each is either translated (`labels`) or named among those that stay as they are (`kept`), by its English. All other text is a sentence. Names, the technologies of a stack, links, dates and the time zone are facts and stay.
- A missing, empty, extra or doubled sentence or label fails the build (`textProblems`, when the module loads): English never stands in for a translation. An English sentence that changed after its translation was made fails a test, not the build (`staleSources`, `cv-text.test.ts`): read the translation again, change it where it has to, then copy the new English into its `from`.
- What a page decides, it decides from the English data, never from translated words: `work`, which tells a job's project from a side project, is worked out from the English role.
- `pnpm exec tsx scripts/translation-sheet.ts <locale>` writes the sheet for a language's reader, every line beside its English with room for a change, to `.tmp/translations/<locale>.html`, outside git. Its rows are made from the data (`translation-rows.ts`), so it can't miss a line: a new function in the words files stops it until it has its inputs there.
- A part that shows words takes `locale` as a required prop and hands it on to the parts it renders. It has no default, because a part left without one would speak English on another language's page and nothing would notice. What exists in English only, the fantasy pages and the 404 page, passes `"en"`.
- A page file only names its language: it renders one shared component (`CvPage.astro` for `/cv`), which is the whole page: the layout, the theme's styles, and the address, title and description its `locale` gives. Only what Astro reads in the page file itself stays there, such as `prerender = false` on the contact error page.
- A sentence built from parts (a period, the availability line, "Portrait of …") is a function in the words file, written whole in each language, never put together from translated words: word order and endings differ (translations spec §5).
- Until Ukrainian's release nothing links to `/uk`, names it or lists it, and no page shows "UA" (translations spec §2). A test may name it only as a value the code must refuse.

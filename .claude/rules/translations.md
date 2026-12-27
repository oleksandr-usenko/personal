---
paths:
  - "src/lib/{locales,way-back}.ts"
  - "src/data/words*.ts"
  - "src/data/cv*.ts"
  - "src/components/{site,cv}/**"
  - "src/components/*.astro"
  - "src/styles/{site-switch,cv}.css"
  - "src/pages/{index,cv,404}.astro"
  - "src/pages/es/**"
  - "src/pages/contact/**"
  - "src/pages/og/home*.astro"
  - "src/layouts/*.astro"
  - "scripts/{build-pages,cv-pdfs,page-links,social-images}.ts"
  - "tests/unit/{locales,borrowed-cv,no-literal-words,way-back}.test.ts"
  - "tests/unit/{cv-text,build-pages,generated-files,page-links}.test.ts"
  - "tests/e2e/{translated-pages,language-switch,seo,way-back}.spec.ts"
  - "tests/helpers/bar.ts"
---

# The site in other languages: the text files, the language switch, the way back and the checks

- `src/lib/locales.ts` lists the languages and each one's addresses, codes and file names. A part that every language renders takes its links from there (`LOCALE_INFO`, `sectionHref`) and never spells one out. English is first on the list and the default.
- The words a page uses, what only a screen reader says included, live in `words.<lang>.ts`, one file per language, each of the type `WORDS` gives it in `words.ts`: a missing or extra word fails the type check. A component every language renders holds no words of its own: every component but the fantasy ones and the covers is on the list of `no-literal-words.test.ts`, or among its exceptions with the reason. What is said about Oleksandr is in the CV data, not here.
- A page's words are plain text and go in as expressions, never with `set:html`: a "<" or an "&" in a translation must not become markup. The same test refuses it. The one exception is the JSON-LD in `BaseLayout.astro`, which is data in a script and not a word.
- A new language is an entry in `locales.ts`, its two text files, a folder of pages that only name it, as `src/pages/es/`, the page its social image is drawn from, as `src/pages/og/home-es.astro`, its image and, where it has a CV of its own, its PDF, both committed, and its line where a test writes the list out (`generated-files.test.ts`, `locales.test.ts`, `seo.spec.ts`). The rest follows from the list: `build-pages.ts`, `cv-pdfs.ts` and `social-images.ts` hand its pages and files to the build's checks, `translated-pages.spec.ts` and the per-language part of `cv-text.test.ts` run for it, and the type check asks for its line in that test's tables and for the one the contact email names it in. Two more lists name the pages: Lighthouse's, which a unit test holds to `build-pages.ts`, and the enlarged-text test's, which nothing checks.
- The language codes (`LanguageSwitch.astro`, translations spec §3) stand in a home page's bar, before the CV link, and in a CV page's top bar, which doesn't print. Nowhere else: the contact result pages, the 404 page and the fantasy pages have none. A code appears only where its page exists, so on a CV page only a language with `ownCv` has one.
- Each code is a plain link to the same page in that language, in a `nav` named in the page's language. It is in Latin letters, and the language's full name follows it visually hidden, in the page's own language too, so that no page needs another alphabet's font. It carries `hreflang`, and the current one `aria-current="true"` and an underline, so that color isn't its only mark. It is at least 24 px each way.
- A home page's bar has four stages, at the same widths in every language, so that it keeps its shape when the language changes. From 768 px it is one line. Below that, the codes and the CV link share the first line with the Formal | Fantasy switch, and the section links take the next. Below 375 px the current language's code steps aside (`display: none`). Below 342 px, and so on enlarged text, all the codes take a line of their own between the two. They are media queries in `site-switch.css`, in rem, because no ancestor of that switch may be a container.
- Each of those widths is the narrowest at which the longest language fits (738, 365 and 333 px) and about 3% more, since Linux draws letters wider than Windows; the first has room for a scrollbar as well. Another code, or a longer word in the bar, means measuring again and changing `BAR_FROM` (`bar.ts`), which `language-switch.spec.ts` holds the page to. Two rules make room for the longer section names of every language but English: a smaller gap, and from 352 to 374 px a smaller size.
- "Formal" and "Fantasy" are the same two English words on every page (translations spec §4). On a page in another language their links carry `lang="en"`, so that a screen reader says them in English.
- The way back from the sheet (`way-back.ts`, translations spec §4): a home page notes its address in `sessionStorage` (`NoteHome.astro`), and again when Back brings it up from the browser's cache. After the sheet's last link, `WayBack.astro` reads the note and points "Formal" at that page and each CV link at its language's CV. Any script can write there, so only an address on the fixed list becomes a link. Nothing is stored beyond the tab, and there is no cookie. Without JavaScript or storage the links stay English.
- A language may borrow the English CV (`ownCv: false`, translations spec §2): its readers get `/cv` and the English PDF. Its two files then hold only what its own pages show (`SiteWords`, `HomeCvText`), and one thing more, `englishCv.note`: what a screen reader hears after "CV" on a link. A line that only a CV page shows is an error in them, not a spare. So a part that every language renders reads `wordsFor` and `homeCvFor`, which hold nothing of a CV page's, and only the CV page reads `cvWordsFor` and `cvFor`, which take a language with a CV of its own (`ownsCv`, `CV_LOCALES`). Every page's links to the CV come from `cvLink`, which gives the English one its `hreflang`; in the bar and the footer `englishCvNote` follows "CV", visually hidden. No language borrows it yet, so `borrowed-cv.test.ts` tries this on a stand-in.
- `/cv` leads back to `/` and holds no script for it. Once a language borrows it, `CvWayBack.astro` writes one by itself (`cvBackScript`): where the tab's note is that language's home page, the back link leads there and "Write to me" to its contact form. Any other note changes nothing.
- Every link on a translated page, by the site's full address too, leads to a page of its language, but for the two switches' (translations spec §4). The alternates, `og:locale` and the sitemap are in the rules for the layout's head, the build checks in the CV's.
- A part that shows words takes `locale` as a required prop and hands it on to the parts it renders. It has no default: a part left without one would speak English on another language's page, unnoticed. What exists in English only, the fantasy pages and the 404 page, passes `"en"`.
- A page file only names its language: it renders one shared component (`CvPage.astro` for `/cv`), which is the whole page, its layout, styles, address and title included. Only what Astro reads in the page file itself stays there, such as `prerender = false` on the contact error page.
- A sentence built from parts (a period, the availability line, "Portrait of …") is a function in the words file, written whole in each language, never put together from translated words: word order and endings differ (translations spec §5).
- Until Ukrainian's release nothing links to `/uk`, names it or lists it, and no page shows "UA" (translations spec §2). A test may name it only as a value the code must refuse. `pnpm check:build` is what keeps a page from naming a language without pages, by a link or an `hreflang` (`page-links.ts`).

# Translations: Spanish and Ukrainian

Status: draft, waiting for Oleksandr's approval. Extends the site spec, whose rules hold here unless this one says otherwise.

## 1. Why, and for whom

The site has one job: a visitor gets in touch. Today it does that in English only. A Spanish version is for recruiters and companies in Spain, where Oleksandr lives; a Ukrainian one is for recruiters and companies in Ukraine. The job stays the same in every language.

**Goals**
- A visitor who reads Spanish or Ukrainian understands within seconds who Oleksandr is and how to write to them, and can do it without meeting English on the way.
- One source for every fact, as today. A translation can't drift from it unnoticed.
- The English pages stay as fast as they are, and the new pages meet the same budgets.

**Non-goals**
- Russian. It isn't planned for now. It stays where it is a fact: among the spoken languages, and in what Lessonberg offers.
- The fantasy pages, the 404 page and the words drawn inside the project covers. They stay in English.
- Choosing a language for the visitor. Nobody is redirected by country or by browser setting.

**Anti-goals: failure even if it works**
- A page that is half one language and half another.
- Spanish that reads like a machine wrote it.

## 2. What exists in which language

| Page | English | Spanish | Ukrainian |
| --- | --- | --- | --- |
| Home page | `/` | `/es` | `/uk` |
| CV page | `/cv` | `/es/cv` | links to `/cv`, and says it is in English |
| CV PDF | `/oleksandr-usenko-cv.pdf` | `/oleksandr-usenko-cv-es.pdf` | the English one, and says so |
| Contact result pages | `/contact/sent`, `/contact/error` | the same under `/es` | the same under `/uk` |
| Social image | `/og/home.png` | `/og/home-es.png` | `/og/home-uk.png` |
| Character sheet, 404 page | yes | no | no |

Oleksandr chose the CV's languages on 2026-12-25: a recruiter in Spain can pass on a Spanish PDF, while a Ukrainian CV would need another font and a third PDF to keep in step.

**Order.** Spanish ships first, with everything both languages need: it uses today's fonts. Ukrainian follows as its own release, after §7's test. Until then no page links to `/uk`, names it or lists it.

## 3. The language switch

Oleksandr chose it from three sketches on 2026-12-25: short codes in the header's bar, EN, ES and UA, always visible and one press away. The other two were a button with a menu, which hides the choice behind a second press, and full names under the bar, which push the page down.

- **On the home pages** the codes stand in the framed bar, before the CV link. The current one has the heading's color and a gold underline, so color isn't its only mark.
- **On the CV pages** the same codes, EN and ES, stand in the top bar in the CV's own style, and don't print.
- **Nowhere else.** The contact result pages have the plain header, in their own language.
- Each code is a plain link to the same page in that language, so it works without JavaScript. A code only appears where that page exists.
- The codes are in Latin letters, so the English page needs no Cyrillic font. "UA" is what Ukrainian sites use; the address and the `lang` value are `uk`, the language's own code.
- The codes are a `nav` named "Language" in the page's language. Each link has its language's full name in visually hidden text after the code, its own `lang` and `hreflang`, and the current one `aria-current="true"`.
- The Formal | Fantasy switch doesn't move or resize (site spec §7.1). Where a phone is too narrow for the codes, the CV link and that switch on one line, the codes take a line of their own. Nothing overlaps or scrolls sideways at 320 px, also with the text at twice its size, and a code's target is at least 24 px each way.

## 4. Moving between languages, the CV and fantasy

- The Formal | Fantasy switch keeps its two English words in every language. It has to be the same size on both sides to hold still while the mode changes, and the sheet is in English.
- The golden haze plays between any home page and the sheet, both ways. Between two home pages nothing plays.
- "Formal" on the sheet, and the CV page's links back to the site, lead to the home page the visitor came from. A home page notes its address in `sessionStorage`, and the pages with such links read it there. Without JavaScript or storage they lead to `/`. Only an address on the fixed list of home pages counts. Nothing is stored beyond the tab, and there is no cookie.
- Every other link inside a translated page stays in its language.

## 5. The text

**Where it lives.** Every fact stays once, in `src/data/cv.ts`: names, companies, products, technologies, links, dates and what is open. Each language adds one file with its sentences for that data, matched by id, and one with the words the pages themselves use: headings, buttons, form labels, messages, titles and descriptions. The English page words move into such a file too. The pages are the same components for every language.

**What the build and the tests hold**
- A missing or extra sentence fails the type check or the build. English is never shown in place of a missing translation.
- Each translated sentence states the same numbers as its English one ("1.3 MB" is "1,3 MB" in Spanish). Numbers inside sentences are repeated by nature, so a test compares them.
- The rules for English copy hold in each language: no phone number, no traction claim for Lessonberg, no title above the one held, no more than the CV says.
- Every character is one the page's fonts can draw.

**Sentences built from parts** (the availability line, dates, "Read every role…") are written per language, not assembled from translated words: Ukrainian changes a city's ending after "from".

**Voice.** First person, plain, in the words a recruiter uses, as in English. Spanish is Spain's, and says "tú". Ukrainian says "ви". Job titles and technologies stay as the trade says them in that language, so "frontend" stays.

**Grammatical gender.** Both languages mark it, in job titles and in the past tense. The copy uses the forms Oleksandr names. Until they are named, a draft words around them and lists each place that needs one.

**Who vouches for it.** Oleksandr reads the Ukrainian. A fluent Spanish speaker reads all the Spanish before it goes live, on a sheet with the English and the Spanish side by side, made from the data so that it can't miss a line. Without that reading, Spanish isn't released.

## 6. The contact form

- The fields, the checks, the honeypot and the rate limit are the same. The form names its language in the address it posts to, as the fantasy form names itself, and the function accepts only the languages on its list; anything else is English.
- The visitor reads every label, error and result in their language, with and without JavaScript. The function answers a rejected field in that language, and a plain post lands on that language's result page.
- The browser's script carries no language: the page hands it the words, as it already does with the success line.
- The email to Oleksandr stays in English and gains one line, "Language: Spanish" or "Language: Ukrainian", so the reply can be in it. A message from the English form gains none.

## 7. Speed, and the Ukrainian fonts

The home page is about 70 ms under its LCP budget in the slowest case (ADR 3), so each addition is measured.

- `/es` and `/es/cv`, and later `/uk`, join Lighthouse with today's budgets, and `pnpm check:build` holds them to what it holds `/` and `/cv` to, the 14 200 bytes of compressed HTML included.
- The English pages load no new file.
- **Ukrainian.** Cormorant Garamond has Cyrillic letters; Karla has none. So `/uk` gets another body font, for all of its body text, so that a line with "React" in it isn't set in two fonts. Oleksandr picks it from real screenshots of the candidates, among those that pass the test below.
- **The test comes before the page is built.** A throwaway `/uk` with real text runs through `pnpm lcp:forced`, and must stay under 1 500 ms. The page needs both alphabets, so with a file for each it would load twice as many fonts. If that is too slow, each face becomes one file with only the characters the page can need. If that is still too slow, the budget isn't lowered: Oleksandr gets the figures and decides.

## 8. Search engines and shared links

- Each page has its own title, description, canonical address, `<html lang>` and `og:locale`.
- Pages that exist in several languages name each other, and themselves, with `hreflang`; English is also the `x-default`. The Ukrainian home page is part of the home pages' set, and `/cv` and `/es/cv` are a set of two.
- The sitemap lists every home page and CV page, and nothing else.
- Each home page has a social image with its own headline and availability line.
- The structured data about Oleksandr is on every home page, with the role in the page's language.

## 9. The Spanish PDF

It is printed from `/es/cv` as the English one is from `/cv`, and holds to the same rules: A4, one column in reading order, at most two pages, one font, no phone number. Spanish runs longer than English. If it passes two pages, its sentences get shorter; the type doesn't get smaller. The headings are the Spanish words applicant tracking systems know.

`pnpm assets` renders both PDFs and every social image, and `pnpm check:assets` compares each.

## 10. How it's built: the approaches

1. **One set of components, and text files per language (chosen).** Each language has thin page files that name it. It adds no code in the browser, and a missing sentence can't ship.
2. **A copy of each page per language.** Quickest to start, but every later change is made three times, and the copies drift apart.
3. **A translation library.** It is made for sites with many languages, plurals and translators at work. Here it adds a dependency and gives a visitor nothing.
4. **Automatic translation in the browser.** It adds a script from another company, and nobody can vouch for the text.

## 11. Decided by Oleksandr, and calls made here

**Oleksandr:** Spanish and Ukrainian, without Russian for now; a Spanish CV page and PDF, and the English ones for Ukrainian readers; the short codes in the bar.

**Calls made while writing this,** each open to change: who the readers are (§1); the addresses, and the same English words in them (§2); Spanish first (§2); English for the fantasy pages, the 404 page and the covers' words (§1); no redirect (§1); the way back to the visitor's language (§4); "Formal | Fantasy" untranslated (§4); "tú" and "ви" (§5); the language line in the email (§6); one body font for all of `/uk` (§7).

**Open:** the word forms (§5), who reads the Spanish (§5), and the Ukrainian body font (§7). None of them holds up the shared groundwork.

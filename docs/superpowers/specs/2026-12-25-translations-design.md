# Translations: Spanish and Ukrainian

Status: approved by Oleksandr on 2026-12-25. Built in two releases: the Spanish one is live since 2026-12-26, the Ukrainian one was built on 2026-12-27. Extends the site spec, whose rules hold here unless this one says otherwise.

## 1. Why, and for whom

The site has one job: a visitor gets in touch. Before these versions it did that in English only. The Spanish one is for recruiters and companies in Spain, where Oleksandr lives: the home page, the CV page and the PDF. The Ukrainian one is for recruiters and companies in Ukraine: the home page, whose readers get the English CV (§2). The job stays the same in every language.

**Goals**
- A visitor who reads Spanish or Ukrainian understands within seconds who Oleksandr is and how to write to them, and can do it without meeting English on the way.
- One source for every fact, as today. A translation can't drift from it unnoticed.
- The English pages stay as fast as they are, and the new pages meet the same budgets.

**Non-goals**
- Russian. It isn't planned for now. It stays where it is a fact: among the spoken languages, and in what Lessonberg offers.
- The fantasy pages, the 404 page and the words drawn inside the project covers. They stay in English.
- Choosing a language for the visitor. Nobody is redirected by country or by browser setting.

**Anti-goals: failure even if it works**
- A page that is half one language and half another. Names, technologies and the trade's English terms (§5) don't count as English.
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

**Order.** Spanish shipped first, with everything both languages need: it uses the fonts the site already had. Ukrainian is a release of its own. Until its page was built, no other page linked to `/uk`, named it or listed it.

## 3. The language switch

Oleksandr chose it from three sketches on 2026-12-25: short codes in the header's bar, EN, ES and UA, always visible and one press away. The other two were a button with a menu, which hides the choice behind a second press, and full names under the bar, which push the page down.

- **On the home pages** the codes stand in the framed bar, before the CV link. The current one has the heading's color and a gold underline, so color isn't its only mark.
- **On the CV pages** the same codes, EN and ES, stand in the top bar in the CV's own style, and don't print.
- **Nowhere else.** The contact result pages have the plain header, in their own language.
- Each code is a plain link to the same page in that language, so it works without JavaScript. A code only appears where that page exists.
- The codes are in Latin letters, so the English page needs no Cyrillic font. "UA" is what Ukrainian sites use; the address and the `lang` value are `uk`, the language's own code.
- The codes are a `nav` named "Language" in the page's language. Each link has the language's full name in visually hidden text after the code, in the page's own language ("UA, Ukrainian" on the English page), so no page holds a letter its fonts can't draw. It has its `hreflang`, and the current one `aria-current="true"`.
- **On a phone** the codes and the CV link share the first line with the Formal | Fantasy switch, which doesn't move or resize (site spec §7.1). That switch is placed over the bar, so the bar has to keep its room free. The section links take the line below.
- **The bar's stages,** measured with three codes, in rem, and the same in every language, so that the bar keeps its shape when the language changes. From 816 px everything is on one line. Below 410 px the codes and the CV link stand closer together, so that a phone 390 px wide shows every code. Below 384 px the current language's code steps aside, which leaves those a visitor can press. Below 360 px, and so on enlarged text, all the codes take a line of their own, between the two others. The longest language needs 775, 398, 374 and 348 px; the rest is room for Linux's wider letters, at least 3% (2.7% at 384 px), and, on the one line, for a scrollbar.
- Nothing overlaps or scrolls sideways at 320 px, also with the text at twice its size, and a code's target is at least 24 px each way.

## 4. Moving between languages, the CV and fantasy

- The Formal | Fantasy switch keeps its two English words in every language. It has to be the same size on both sides to hold still while the mode changes, and the sheet is in English. So it looks the same on `/uk` too, where the rest of the text is in another font: the page brings the ten letters of those two words in the font they have on the sheet (§7).
- The golden haze plays between any home page and the sheet, both ways. Between two home pages nothing plays.
- **From the sheet,** "Formal" leads to the home page the visitor came from, and the CV link to that language's CV. A home page notes its address in `sessionStorage`, and the sheet reads it there.
- **To the English CV.** Every link to it on the Ukrainian pages says that it is in English, and has `hreflang="en"`. The button in the hero and the link under the experience say it in words everyone sees; "CV" in the bar and in the footer says it to a screen reader only.
- **From a CV page,** `/es/cv` always leads back to `/es`. `/cv` leads to `/uk` when that is the address noted, since Ukrainian readers get the English CV, and otherwise to `/`; "Write to me" there goes with it, to the contact form of the same home page. So a visitor who changes from the Spanish CV to the English one goes on in English.
- Without JavaScript or storage these links lead to the English pages. Only an address on the fixed list of home pages counts. Nothing is stored beyond the tab, and there is no cookie.
- Every other link inside a translated page stays in its language.

## 5. The text

**Where it lives.** Every fact stays once, in `src/data/cv.ts`: names, companies, products, technologies, links, dates and what is open. Each language adds one file with its sentences for that data, matched by id (a role's bullets by their order), and one with the words the pages themselves use: headings, buttons, form labels, messages, titles, descriptions and what only a screen reader says. The English page words are in such a file too. The pages are the same components for every language. A language whose readers get the English CV holds in its two files only what its own pages show, and one thing more: what a screen reader hears after "CV", that it is in English.

**Short labels are text too:** the name, skill tags, skill groups, practices, the degree, spoken languages and their levels, places, the work authorization. Each one is either translated or on a list of those that stay as they are, such as "TypeScript" or "Code Review" where the trade says it in English. So nothing stays English by accident. What a list of technologies names is a fact and stays as it is, "Monorepo" included.

**The name** is such a label, not a fact of a translation's own. Spanish keeps it; the Ukrainian pages write "Олександр Усенко", as Oleksandr chose on 2026-12-27. The English CV and its PDF keep the Latin letters for every reader.

**What the build and the tests hold**
- A missing or extra sentence fails the type check or the build. English is never shown in place of a missing translation. A language whose readers get the English CV holds only what its own pages show, so there a line that only the CV page shows, the country's name among them, is an extra one.
- Each translation records which English sentence it was made from. When that sentence changes, a test fails and names the translations to look at again.
- Each translated sentence states the same numbers as its English one ("1.3 MB" is "1,3 MB" in Spanish). Numbers inside sentences are repeated by nature, so a test compares them.
- The rules for English copy hold in each language: no phone number, no traction claim for Lessonberg, no title above the one held, no more than the CV says.
- Every character is one the page's fonts can draw.

**Sentences built from parts** (the availability line, dates, "Read every role…") are written per language, not assembled from translated words: Ukrainian changes a city's ending after "from", and the name's in "Portrait of …". Each such form is written once, and a word that lacks the one a sentence needs stops the build. The months' short names are part of the text as well, not JavaScript's own (`Intl`).

**Voice.** First person, plain, in the words a recruiter uses, as in English. Spanish is Spain's, and says "tú". Ukrainian says "ви". Job titles and technologies stay as the trade says them in that language: "frontend" stays in Spanish, and in Ukrainian the job titles are in English, the role in the headline and in the structured data too.

**Grammatical gender.** Both languages mark it, in job titles and in the past tense. The Ukrainian uses the masculine forms ("розробив"), Oleksandr's choice. The Spanish words its way around every form that would need one.

**Who vouches for it.** Oleksandr reads the Ukrainian, and can do so before its release and after it. A fluent Spanish speaker reads all the Spanish on a sheet with the English and the Spanish side by side, made from the data so that it can't miss a line. That reading follows the release and doesn't hold it (Oleksandr's decision, 2026-12-26); what it finds is fixed afterwards. The same sheet can be made for the Ukrainian, with its own instructions in English. Before the release, a second AI model, which didn't write the text, reads it beside the English: the language, the meaning, what is claimed, and the numbers, those in words too.

## 6. The contact form

- The fields, the checks, the honeypot and the rate limit are the same. The form names its language in the address it posts to, as the fantasy form names itself, and the function accepts only the languages on its list; anything else is English.
- The visitor reads every label, error and result in their language, with and without JavaScript. The function answers a rejected field in that language, and a plain post lands on that language's result page.
- The browser's script carries no language: the page hands it every word it shows, as it already does with the success line. The error lines and "Sending…" move out of the script for that.
- Two things stay out of reach. A browser's own hint about an empty or malformed field comes in the browser's language, as on any site. And if the function itself fails, a visitor without JavaScript sees the host's English error page.
- The email to Oleksandr stays in English and gains one line, "Language: Spanish" or "Language: Ukrainian", so the reply can be in it. A message from the English form gains none.

## 7. Speed, and the Ukrainian fonts

The home page is about 70 ms under its LCP budget in the slowest case (ADR 3). On 2026-12-25, before its larger scripts left the HTML, it was about 1 000 bytes of compressed HTML under the line past which a page costs one more round trip, 150 ms. Longer sentences use that room up: Spanish took a third of it, and Ukrainian, whose letters take two bytes each, came by a rough estimate to some 1 500 bytes over the line. So each language was tried before its page was built.

- `/es`, `/es/cv` and `/uk` are in Lighthouse's run with the English pages' budgets, and `pnpm check:build` holds each to what it holds its English page to.
- **The trial.** A throwaway page with real text runs through `pnpm lcp:forced`, and must stay under 1 500 ms. If it doesn't, the HTML gets lighter first, as it did for Ukrainian: the larger scripts written into it moved to files that wait for the first paint, as the Guild invite panel's scripts do. No words are cut for speed, and the budget isn't lowered. If nothing is enough, Oleksandr gets the figures and decides.
- **Spanish passed its trial** with nothing made lighter: 13 697 of 14 200 bytes, a forced LCP of 1 428 to 1 431 ms for the home page, the same as for the English one, and 1 353 to 1 358 ms for the CV page. As built, on 2026-12-26, `/es` is 13 499 bytes and `/` 13 172, and the slowest of five forced samples is 1 430 ms for `/es`, 1 432 ms for `/`, 1 361 ms for `/es/cv` and 1 364 ms for `/cv`.
- **Ukrainian passed it only once the scripts had left the HTML.** With them in it, the trial's page was 14 756 bytes and its forced LCP 1 578 ms. With them waiting for the first paint it was 1 429 to 1 432 ms.
- **The trailing slash.** Lighthouse's own server answers `/es` with a redirect to `/es/`, which Vercel doesn't. That round trip took the page to 1 580 ms and more, over its budget for a delay no visitor meets. So Lighthouse and `pnpm lcp:forced` ask for `/es/` and `/uk/`. The CV pages are asked for without the slash and meet their budget redirect included.
- **The home pages' larger scripts wait for the first paint,** since 2026-12-27 and in every language, because Astro can't write a script into one page and make it a file for another (ADR 3). Every home page, the English one included, asks for two small files after its first paint: the contact form's script, and the covers' with the haze's warm-up. Nothing new loads before it. That took the HTML of `/` to 12 036 bytes and of `/es` to 12 323; the slowest of five forced samples is 1 431 ms for both.
- **As measured for the Ukrainian release,** on 2026-12-27: `/uk` is 13 802 bytes of compressed HTML, `/es` 12 382 and `/` 12 068. The slowest of fifteen forced samples is 1 431 ms for `/uk`, 1 430 ms for `/` and 1 429 ms for `/es`. Nothing shifts (CLS 0). ADR 3 has every page's range.

**The Ukrainian fonts.** Cormorant Garamond has Cyrillic letters; Karla has none. So the Ukrainian pages have another body font, for all of their body text, so that a line with "React" in it isn't set in two fonts. It is Fixel Text, which Oleksandr picked on 2026-12-27 out of three that had passed the trial.

| Font | Bytes | Loaded |
| --- | --- | --- |
| Cormorant Garamond 600, both alphabets | 19 696 | before the first paint |
| Fixel Text 400 | 13 032 | before the first paint |
| Fixel Text 600 | 15 648 | before the first paint |
| Fixel Text 500 | 15 620 | when the page draws with it |
| Karla 600, ten letters | 1 468 | when the page draws with it |

- **One file a face.** The page needs both alphabets, and with a file for each it would load twice as many. So each file has both, and only the characters the page can need, those a visitor may type into the form included.
- **The display font is a file of its own here,** though one with both alphabets could serve every language. So the English and the Spanish pages keep the file their speed was measured with, and no page of theirs loads another font than before. It costs a second file in the repository.
- **The mode switch's ten letters.** The words "Formal" and "Fantasy" stay in Karla (§4). The whole file, 13 432 bytes, took the trial's page over its budget, to 1 505 ms; the ten letters didn't. If the two words ever change, the file is made again, and a test says so. It keeps the short program for hints that Karla has. Without it a Linux that hints fonts in full spaces the letters differently, and the switch stood a pixel off between `/uk` and the sheet; GitHub's checks showed it, and a test asks for the program now.
- **What was changed in Fixel.** It gained the no-break space and the letter apostrophe (U+02BC), which it lacked, in the shapes of its own space and of "’". It lost the ligatures that draw a sign in place of letters: they turned a few words into a trident or a logo and "->" into an arrow, also in what a visitor types into the form. And its lines are set so that capitals stand where Karla's do.
- How each file was made is written above its family in `astro.config.ts`: the source, its SHA-256 and the commands. The fonts' licenses (the SIL Open Font License) stand beside the files, and each file names its own inside, since the site serves the file alone.

## 8. Search engines and shared links

- Each page has its own title, description, canonical address, `<html lang>` and `og:locale`.
- Pages that exist in several languages name each other, and themselves, with `hreflang`; English is also the `x-default`. The Ukrainian home page is part of the home pages' set, and `/cv` and `/es/cv` are a set of two.
- The sitemap lists every home page and CV page, and nothing else.
- Each home page has a social image with its own headline and availability line.
- The structured data about Oleksandr is on every home page, with the role in the page's language and the spoken languages as codes, never as translated names. The name in it is the one the data has; a page that writes it in other letters adds its own as the `alternateName`.

## 9. The Spanish PDF

It is printed from `/es/cv` as the English one is from `/cv`, and holds to the same rules: A4, one column in reading order, at most two pages, one font, no phone number. The English one already fills its two pages, and Spanish runs longer. So the Spanish sentences are written tightly from the start, one version for the home page, the CV and the PDF alike, and the type doesn't get smaller. It comes to two pages with no point left out, and the second has room for about one more line. If a later change, or the wider letters of GitHub's Linux, takes it to a third, the text is tightened or the printed CV leaves a point out, and Oleksandr chooses. Leaving one out is built then; the web page keeps them all. The headings are the Spanish words applicant tracking systems know.

`pnpm assets` renders both PDFs and every social image, and `pnpm check:assets` compares each.

## 10. How it's built: the approaches

1. **One set of components, and text files per language (chosen).** Each language has thin page files that name it. It adds no code in the browser, and a missing sentence can't ship.
2. **A copy of each page per language.** Quickest to start, but every later change is made three times, and the copies drift apart.
3. **A translation library.** It is made for sites with many languages, plurals and translators at work. Here it adds a dependency and gives a visitor nothing.
4. **Automatic translation in the browser.** It adds a script from another company, and nobody can vouch for the text.

## 11. Decided by Oleksandr, and calls made here

**Oleksandr:** Spanish and Ukrainian, without Russian for now; a Spanish CV page and PDF, and the English ones for Ukrainian readers; the short codes in the bar; in the Ukrainian text the masculine forms and the name in Cyrillic letters, and Fixel Text for its body.

**Calls made while writing this,** each open to change: who the readers are (§1); the addresses, and the same English words in them (§2); Spanish first (§2); English for the fantasy pages, the 404 page and the covers' words (§1); no redirect (§1); the way back to the visitor's language (§4); which code steps aside on a narrow phone (§3); "Formal | Fantasy" untranslated (§4); "tú" and "ви" (§5); the language line in the email (§6); one body font for all of `/uk` (§7).

**Calls made while building it,** each open to change too:
- A home page notes its address a second time whenever the browser shows it (`pageshow`). Back can bring a page up from the browser's cache, where no script runs anew. Without the second note, going from `/es` to `/`, back to `/es` and on to the sheet left `/` noted, and "Formal" opened the English page, against §4. It costs 82 bytes of script. A sheet that itself comes up from that cache keeps the links it was loaded with, so a jump of several steps through the history can lead to the earlier language.
- The home page's bar takes one line from 816 px, in English too, where it was 640 px: the codes need the room, and two of them alone needed 768 px. Between the two widths an English visitor now sees the two-line bar of a phone, on a tablet held upright too. In the same way the codes move the two actions in the English CV's bar to a second line below about 565 px, where it was about 470 px.
- A code that steps aside is gone for a screen reader too (`display: none`); the page's `lang` says which language it is.
- Every language but English has a smaller gap between the section links, and from 352 to 374 px a smaller size, since its section names are longer. Below 352 px the last of them may stand alone on a second row.
- On a narrow phone with the text at twice its size, the headings of the sections and of the contact result pages are a little smaller than before, in every language, so that "Habilidades" and "enviado." stay whole at 320 px. Two Ukrainian headings have longer words still, the name in the hero ("Олександр") and the title of a result page ("Повідомлення"). They get a smaller size there for Ukrainian only, so nothing changes in the other languages.
- The hero's headline leaves no word alone on its last line, in every language. That moved a line of the Spanish page at some widths, on a phone 390 px wide among them, and of the English one between 429 and 446 px and between 641 and 655 px.
- A cover plays for a mouse that is on it already when the covers' script comes (§7). Not where there is a touch screen: the browser can't tell there whether it was a finger, so the cover waits until a mouse comes to it.
- The switch's two English words carry `lang="en"` on a page in another language, so that a screen reader says them in English, and the switch's own name is translated (§4).
- The website named on the Spanish CV, on the page and in the PDF, opens `/es`. It reads "oleksandr-usenko.com", as on the English one (§9).
- A missing page word fails the type check. A missing sentence of the CV data fails the build. An English sentence or word that changed after its translation was made fails a test. What no formal page shows isn't translated (§5).
- The fantasy form is in English whatever language a post names, and the email's language line comes after the one that names that form (§6).
- `/es/cv` shares the Spanish home page's social image, as `/cv` shares the English one's. `og:locale` is `en_US`, `es_ES` and `uk_UA` (§8).
- Where a test needs a language that the site must refuse, it takes German (`de`), which is on no list.

**Open:** a fluent speaker's reading of the Spanish, and Oleksandr's own of the Ukrainian (§5). Neither holds up a release.

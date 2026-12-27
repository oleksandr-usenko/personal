---
paths:
  - "src/data/**"
  - "src/lib/format.ts"
  - "scripts/translation-*.ts"
  - "tests/unit/{cv-data,cv-text,uk-text,format,translation-rows}.test.ts"
  - "tests/helpers/{english-left,english-of-words,latin,numbers,text-rules}.ts"
  - "tests/unit/snapshots/**"
  - "tests/e2e/{translated-pages,translation-sheet}.spec.ts"
---

# The CV data, and what the site may claim

- `cv.ts` is parsed by `cvSchema` (`schema.ts`) when it is imported, so a fact in the wrong shape fails the build. The schema is strict: a field it doesn't know, a phone included, is refused. Its text is the CV's, word for word where the CV has it; what the CV lacks (a project's product, what was built and its outcome) is written plainly and kept true.
- `cv-data.test.ts` checks the whole object against `PHONE_PATTERN`, that experience is newest first, that ids are unique, and the Lessonberg, work-role, character and project-order rules below.
- Lessonberg is presented on what was built, never on traction: no user counts, no "used by tutors", nothing that implies an audience it doesn't have. It is live and free to use (site spec §5).
- Where the site words a fact itself (the headline, the home page's description, a project's text and role), it claims no more than the CV: its titles, its numbers and its verbs ("led", "made the architectural decisions"). A work project's role is the title held at that company (`cv-data.test.ts`).
- Every character is one the fonts can draw, inside their latin subset (`cv-data.test.ts`). One outside it is drawn in a fallback font, Arial on Windows and whatever CI's Linux runner has: that is why the Computools title says "then" where the CV has an arrow.
- Apunterra and Lessonberg come first among the projects: both are whole products built alone, the second half of the headline. The work projects follow, newest first. Apunterra's `status` says where it stands (live, and where its app can be had); change it when that changes, first of all when the app reaches the EU's App Store.
- On both, his role is "Sole owner and developer": "engineer" or "developer" alone reads as a hire at someone else's company (`cv-data.test.ts`).
- `skillTags` stay in order of tier: core, strong, working (`cv-data.test.ts`).
- A project with `showOnCv: false` shows on the home page only; its `cvBullets` stay empty.
- A project is named after its product and links to the product's site, work products too: Twind and Acteamo, not "the rewrites" or "the module" (`cv-data.test.ts`). Only a side project has a `status`, saying where it stands; a work product has none.
- A work project's `built` and every project's `outcome` stay in the data, though no page shows them.
- A CV page reads the data as `cvFor(locale)` (`cv-text.ts`), in its language and without what no formal page shows: outcomes, milestones and a work project's `built`. All the rest that is formal, the social images and the structured data included, reads `homeCvFor(locale)`, which also leaves out what only a CV page shows: the summary, the work authorization, the remote note, the country, the projects' `cvBullets` and every bullet of a role past its first `HOME_BULLETS`. The fantasy pages read `cv` itself.
- On `/` and `/cv`, numbers live in the bullet or project text they belong to: no strip of proof numbers. Fantasy mode restates none of them (site spec §4).
- Each project has its `milestones`: ordered facts, each done or not, worded only from what the data already says, never a new claim, and never repeating Apunterra's `status`, which changes on its own (`cv-data.test.ts` checks their order and which are done). Lessonberg gets no traction milestone. Fantasy mode shows them as raid bosses (site spec §7.4).
- Oleksandr's own CV, kept outside this repo, carries the same facts: when one changes here, say that his CV needs the same change.
- A change to the data changes the CV pages, their PDFs and the social images, every home page's and the character sheet's (its name, guild tag and realm come from the data): run `pnpm build && pnpm assets` and commit the new PDFs and images with it. `pnpm test` fails on a stale image, and CI's `pnpm check:assets` on any of them.
- Dates are `YYYY-MM` strings, or `present` for a role's end. `formatPeriod` turns them into "Oct 2025 – Oct 2026", and `availabilityLine` builds the hero's availability sentence from `identity.availability` and the location, so a change of status is one field, and the same words in each language's home page description, which is written whole (`format.test.ts` fails until the two agree).

## The data's text in other languages

- What the CV data says in another language is that language's `cv.<lang>.ts`, listed in `CV_TEXTS`: a `CvText` (`cv-text.ts`), or a `HomeCvText`, which has only what a home page shows, where the language borrows the English CV. Roles and projects go by their id, bullets by their order, and each sentence stands beside the English one it was made from, word for word (`from`).
- The short labels are the name, the skill tags, the skill groups' labels and items, the degree, the institution, the spoken languages and their levels, the city and the country. Each is translated (`labels`) or named, by its English, among those that stay (`kept`). All other text is a sentence. The names of companies and products, the technologies of a stack, links, dates and the time zone are facts and stay.
- A missing, empty, extra or doubled sentence or label fails the build (`textProblems`, when the module loads): English never stands in for a translation. An English sentence that changed after its translation was made fails a test, not the build (`staleSources`, `cv-text.test.ts`): read the translation again, change it where it has to, then copy the new English into its `from`. A page's words carry no `from`: the English each language's were made from is in `tests/unit/snapshots/english-of-words.<lang>.json`, and a changed English word fails the same test. Read those translations again, then run it with `-u`.
- The rules for the English copy hold in every language, and `cv-text.test.ts` holds each to them: the same numbers as in English, no phone number, no traction claim for Lessonberg, a work project's title the one held and no higher, only characters the fonts can draw. English stays only where the language's rules say so (`TEXT_RULES`, `text-rules.ts`), and `translated-pages.spec.ts` looks for the rest on the page itself: its head, its hidden words, its data attributes and its inline scripts too, and one English word of the pages inside a longer line. Ukrainian isn't on the list of languages yet, so `uk-text.test.ts` holds its two files to the same, the fonts' characters aside, and to what is its own: every word in Latin letters is a name the data keeps or stands in the rules' `latinAllowed`.
- Between a number and its unit stands a no-break space, so that no line ends between the two: "%", "s", "MB" and "kB" in Spanish, "с", "МБ" and "кБ" in Ukrainian, which writes "30%" without any. The text files write it as `\u00A0`, because the character itself looks like any other space and gets lost (`looseUnit`, `cv-text.test.ts`).
- The Spanish sentences are one version for the home page, the CV and the PDF, written tight, because the PDF has at most two pages and its type doesn't get smaller (translations spec §9). A change to one of them means `pnpm build && pnpm assets` and a look at the PDF's page count.
- Ukrainian is in the first person with masculine forms, and says "ви". Spanish is Spain's: it words every line around a form that would give Oleksandr's gender away, and says "tú".
- A language's text is drafted whole, as a table beside the English. A second AI model, which didn't write it, reads it before the release, and a fluent speaker reads the sheet after it (translations spec §5).
- What a page decides, it decides from the English data, never from translated words: `work`, which tells a job's project from a side project, is worked out from the English role.
- `pnpm exec tsx scripts/translation-sheet.ts <locale>` writes the sheet for a language's reader to `.tmp/translations/<locale>.html`, outside git: every line beside its English, a field for a change, a button to copy them. Its rows come from the data (`translation-rows.ts`), so none is missed: a new function in the words files stops it until its inputs are there.

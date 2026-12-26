---
paths:
  - "src/data/**"
  - "src/lib/format.ts"
  - "tests/unit/{cv-data,format}.test.ts"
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
- The formal pages read the data as `cvFor(locale)` (`cv-text.ts`), in their language and without what none of them shows: outcomes, milestones and a work project's `built`. The fantasy pages read `cv` itself.
- On `/` and `/cv`, numbers live in the bullet or project text they belong to: no strip of proof numbers. Fantasy mode restates none of them (site spec §4).
- Each project has its `milestones`: ordered facts, each done or not, worded only from what the data already says, never a new claim, and never repeating Apunterra's `status`, which changes on its own (`cv-data.test.ts` checks their order and which are done). Lessonberg gets no traction milestone. Fantasy mode shows them as raid bosses (site spec §7.4).
- Oleksandr's own CV, kept outside this repo, carries the same facts: when one changes here, say that his CV needs the same change.
- A change to the data changes /cv and the social images, the home page's and the character sheet's (its name, guild tag and realm come from the data): run `pnpm build && pnpm assets` and commit the new PDFs and images with it. `pnpm test` fails on a stale image, and CI's `pnpm check:assets` on any of them.
- Dates are `YYYY-MM` strings, or `present` for a role's end. `formatPeriod` turns them into "Oct 2025 – Oct 2026", and `availabilityLine` builds the hero's availability sentence from `identity.availability` and the location, so a change of status is one field, and the same words in each language's home page description, which is written whole (`format.test.ts` fails until the two agree).

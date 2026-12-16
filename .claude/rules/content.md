---
paths:
  - "src/data/**"
  - "src/lib/format.ts"
  - "tests/unit/{cv-data,format}.test.ts"
---

# The CV data, and what the site may claim

- `cv.ts` is parsed by `cvSchema` (`schema.ts`) when it is imported, so a fact in the wrong shape fails the build. The schema is strict: a field it doesn't know, a phone included, is refused. Its text is the CV's, word for word where the CV has it; what the CV lacks (a project's problem and outcome) is written plainly and kept true.
- `cv-data.test.ts` checks the whole object against `PHONE_PATTERN`, that experience is newest first, that ids are unique, and the two project rules below.
- Lessonberg is presented on what was built, never on traction: no user counts, no "used by tutors", nothing that implies an audience it doesn't have. It is live and free to use (site spec §5).
- Apunterra and Lessonberg come first among the projects: both are whole products built alone, the second half of the headline. Apunterra's `status` says where it stands (closed beta, App Store review); change it when that changes.
- A project with `showOnCv: false` shows on the home page only; its `cvBullets` stay empty.
- The headline is a draft until Oleksandr confirms it; launch waits for that (site spec §11).
- A change to the data changes /cv and the social image: run `pnpm build && pnpm assets` and commit the new PDF and image with it. `pnpm test` fails on a stale image, and CI's `pnpm check:assets` on either.
- Dates are `YYYY-MM` strings, or `present` for a role's end. `formatPeriod` turns them into "Oct 2025 – Oct 2026", and `availabilityLine` builds the hero's availability sentence from `identity.availability` and the location, so a change of status is one field.

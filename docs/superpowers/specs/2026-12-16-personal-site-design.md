# Personal website: design

Date: 2026-12-16. Status: approved by Oleksandr on 2026-12-16, and kept in step with the code since.

## 1. Intent

Oleksandr Usenko is a senior frontend engineer (React, TypeScript, Vue; 10+ years) based in Valencia and available immediately. He wants a personal website that does one job: **get recruiters and hiring managers to contact him**, for a full-time role or a temporary B2B contract. ("Freelance" here means B2B contract work with the same profile as a job, so there is one audience, not two.)

The site has a second layer that shows his hobby, World of Warcraft: a **fantasy mode** where he is a character on an MMO character sheet. His desk gear fills the equipment slots, his machines are mounts and his projects are raids. That mode is the thing people remember and share; it must never cost him a contact.

The site is itself a work sample. His CV claims Core Web Vitals work, bundle-size work and WCAG accessibility, and a technical reader may open devtools or the GitHub repo. The site has to live up to those claims.

## 2. Goals, non-goals, anti-goals

**Goals**
- A visitor knows within seconds who he is, what he builds, that he's available, and how to contact him.
- Contact is one click away on every page, in every mode.
- One source of truth for CV facts, rendered three ways (site, CV page, fantasy mode).
- Near-perfect performance and accessibility (budgets in §10).
- Fantasy mode carries real CV information inside the joke, so a recruiter who plays along still learns something.

**Non-goals (for now)**
- Blog, CMS, admin interface.
- Languages other than English (keep content structured so adding them later is possible, but don't build i18n).
- A light/dark theme switch.
- Painted item icons at launch (see §7.5).

**Anti-goals: failure even if it technically works**
- A visitor leaves impressed but can't find how to reach him.
- A conservative recruiter lands on fantasy mode first. Fantasy mode is never the default.
- It looks like a Blizzard Armory clone, or uses any Blizzard asset, font, name or texture.
- The site contradicts the CV: slow, janky, inaccessible.
- His phone number is published anywhere on the site, including the downloadable PDF.
- CV facts are maintained in two places and drift apart.

## 3. Structure: three views

| URL | What | Look |
|---|---|---|
| `/` | The main site everyone lands on | "Armor off": dark indigo, warm gold, portrait frame (§5) |
| `/cv` | A one-page CV; its print version is the downloadable PDF | Swiss grid: white, big grotesk type, one red (§6) |
| `/fantasy` (+ tab routes) | The character sheet | MMO character sheet, original art (§7) |

Header on `/`: Portfolio, Experience, Skills, Contact, a **CV** link, and a **Formal | Fantasy** switch (phase 2 only, §11).

The `/cv` link is what he puts on job applications and LinkedIn when he wants the most formal first impression.

**Mockups** live in [`docs/design/mockups/`](../../design/mockups/):
- `site-armor-off.png`: direction C, the look of `/`.
- `cv-swiss-grid.png`: direction A, the screen look of `/cv`.
- `fantasy-sheet.png` and `fantasy-sheet-tooltip-fixed.png`: the character sheet. The second has the tooltip placed correctly, over the keyboard and clear of the right-hand column.
- `formal-directions.html` and `fantasy-sheet.html`: the HTML behind them, for exact tokens. Their copy is the first draft: where it differs from `src/data/cv.ts`, the data wins (the headline changed when Oleksandr confirmed it, and the strip of proof numbers and the work projects' names went in his content corrections of 2026-12-18). These are fragments that were rendered inside a preview frame, so they don't stand alone. `formal-directions.html` also contains direction B, "Engineer datasheet", which was **not** chosen.

The mockups set the direction, layout, tokens and copy tone. They are not pixel specs, and there is no separate design phase: Oleksandr reviews the built pages (call made during review, §14).

Decision history: Oleksandr first proposed three switchable modes (official, default, fantasy). We agreed instead to give each look its own job, because visitors can't tell "official" from "default" and the people who'd need "official" wouldn't look for it. He accepted this as "let's see how it goes; easy to change".

## 4. Content model

One typed data source for CV facts, validated against a schema at build time (Astro content collections with Zod, or a typed TS module; builder's choice). It holds:

- Identity: name, role line, location and timezone, availability ("Available now", open to full-time and B2B contracts), email, LinkedIn URL, GitHub URL. **No phone number in the data at all.**
- Headline (confirmed by Oleksandr on 2026-12-16): "Senior frontend engineer. Ten years building B2B products, seven of them owning the frontend architecture, and I ship whole products on my own."
- Experience: CTAIMA, Datacave AG (Acteamo), Cleveroad, Computools, with dates, stack and bullets exactly as in the CV (`Oleksandr_Usenko_Resume.pdf`, December 2026). The source PDF stays on Oleksandr's machine. Transcribe its content into the data **without the phone number**, and **never commit that PDF** to the repo. The only PDF in the repo or on the site is the one generated from `/cv`.
- Projects: four, each named after its product and linking to its site: Apunterra and Lessonberg, built alone (his role on both: sole owner and developer), then Twind (at CTAIMA) and Acteamo (at Datacave AG), the products he worked on in his jobs. On Twind he built the Inspections and Incidents module alone and worked on many of its other modules as part of the team.
- Skills with a depth tier (core, strong, working). This drives the colored edge on skill tags (§5).
- Numbers, each inside the role bullet or project text it belongs to, never in a strip of their own (Oleksandr found a strip of metrics out of place, 2026-12-18): build time 43 s to 2.6 s (94%), initial JS chunk −30% (1.3 MB to 0.9 MB), LCP 1.7 s to 1.1 s, teams of 5 to 8 led, about 50 screens built, about 100 client companies.
- Education (Master's in Applied Mathematics, 2015) and languages (English C1, Spanish B1, Ukrainian and Russian native).

Fantasy mode adds its own layer on top, **keyed to fact IDs** so it can't drift from the CV: item names, slot assignment, rarity, flavor text, "Equip" lines that reference facts, real-item details, icon reference and icon credit. If a referenced fact is removed, the build fails.

## 5. Main site (`/`)

**Look (chosen from mockups as direction C, "armor off")**
- Palette: base `#22253A` with a soft radial glow toward `#34305A`; surface `#2C3049`; text `#ECE6D8`; muted `#A9A6B8`; gold accent `#D9B45A`; "available" green `#7BD88F`. Skill-depth edges: core `#FF8A3D`, strong `#A970FF`, working `#4C9BFF`.
- Type: Cormorant Garamond (name and headings), Karla (body). Self-hosted and subset.
- Dark only.

**Sections, in order**
1. Hero: portrait in a gold ring that draws itself once on load, name, headline, availability line with a green dot, **Write to me** (scrolls to or opens contact) and **Download CV (PDF)**, then skill tags with depth-colored edges. There is no legend: Oleksandr had it removed on 2026-12-22, accepting that nothing visible then names a tag's tier (WCAG 1.4.1). The tags are listed by depth, core first, which only hints at it, and each exposes its tier as text to assistive tech.
2. Portfolio (called Projects until 2026-12-22; the data still says projects): four big tiles without a box, two to a row and one on a phone (Oleksandr's choice, 2026-12-22; they were case studies in a list, which told his work at Datacave AG and CTAIMA a second time beside Experience). Each one: a large 16:10 cover, the name, his role, what the product is, the stack, and a link to the product's site, which opens in a new tab like every link to another site and which the cover opens too. Only a side project's tile says what he built and carries a status line, saying where it stands; what he did on Twind and Acteamo is in Experience. A cover is a small drawn scene of what the product does, with the product's own character where it has one: Slotly for Apunterra, Professor Whiskerstein for Lessonberg. Twind's and Acteamo's are original drawings with invented names: no logo, screenshot or client data of an employer. A scene is decoration, hidden from assistive tech. It waits on its first frame and plays when the mouse stays on the cover or the keyboard reaches the tile's link, never by itself and never on a touch (Oleksandr's choices, 2026-12-22: motion nobody asked for can annoy, and a scene that waited on its last frame jumped when it set off). Apunterra and Lessonberg first: both are whole products shipped solo, which is the second half of the headline (confirmed: both repos contain only his commits).
   - **Apunterra**: an online booking platform for beauty and wellness services, made of a React web portal, a React Native mobile app and a Go backend. Closed beta; the mobile app was submitted to App Store review on 2026-12-16.
   - **Lessonberg**: a workspace for language tutors, built around its homework generator (AI-generated exercises with answer checking), with a lesson calendar and file storage since; four interface languages. The homework generator is still its main purpose and comes first. It's live and free to use, but hasn't been promoted. Present it on what was built, never on traction: no user counts and no "used by tutors" phrasing.
3. Experience: the four roles, condensed to their first four bullets. The numbers stay in the bullets. A career line runs down the roles and fills as the reader scrolls.
4. Skills, languages, education.
5. Contact (§8).
6. Footer: email, LinkedIn, GitHub, CV link, privacy note for the contact form; icon credits once fantasy mode ships.

## 6. CV page (`/cv`)

**Screen look (chosen from mockups as direction A, "Swiss grid")**: white `#FFFFFF`, ink `#000000`, grey `#6B6B6B`, red `#E30613`; Hanken Grotesk; a strict grid with a huge name and a narrow facts column (availability, open to, based in, main stack).

"One-page CV" means one **web** page. The printed PDF is **A4** (he's in the EU, targeting EU and international teams) and may run to **two pages**, like the current CV. It uses the same full bullets as the site; there is no shortened variant (call made during review, §14). The PDF test checks the paper size and that it is at most two pages.

Its sections are Summary, Experience, Portfolio, Skills, Education and Languages. Portfolio is the home page's word, on the page and in the PDF (Oleksandr's choice, 2026-12-22).

**Print and PDF**: the print stylesheet is a separate **single-column** layout in plain reading order, close to the current CV PDF. Applicant tracking systems extract text in order, and a printed multi-column grid would scramble it. The site's "Download CV (PDF)" serves this PDF, which has no phone number.

The PDF is generated from `/cv` with a headless browser, so it can never drift from the data. Requirements: it is regenerated whenever the data changes, and a test extracts its text and checks the reading order (name, then summary, then experience in order). Where generation runs (Vercel build, CI, or a local script plus a "PDF is current" check) is the builder's call, because a browser may not be available in Vercel's build image.

## 7. Fantasy mode (`/fantasy`)

### 7.1 Layout (approved as a first iteration from the mockup)

- Top: tabs (Character, Raids, Achievements, Reputation, Mounts and pets) and the Formal | Fantasy switch.
- Header: name; `<Looking for Guild>` in green (his availability, in character); "Max-level Frontend Engineer, Architect specialization. Realm: Valencia (CET)"; a buff, "Flask of Espresso: focus +20% for 1 hour".
- Calls to action: **Invite to guild** (full-time role) and **Invite to group** (B2B contract). Both open the same contact form as the main site, with the matching topic preselected.
- Character tab: a "paper doll" (slots down both sides of the character art, main hand and off hand underneath) plus a side column with Attributes (real numbers from §4) and Raid progress.
- Visual tokens: base `#1B1E33` with a radial glow, panels `#23263F`, gold frame `#B8954A`/`#D9B45A`, parchment text `#E9E2CF`. Rarity: legendary `#FF8A3D`, epic `#A970FF`, rare `#4C9BFF`, uncommon `#3FD06B`. Type: Cinzel for names and headings, Karla for body.

The paper-doll arrangement is a convention shared across RPGs and is fine to use. What must be original: icons, frame art, textures, fonts, logos, and names. Never use "Armory" or any Blizzard asset.

### 7.2 Gear (first draft from the mockup; names to be confirmed by Oleksandr)

| Slot | Item (display name) | Real thing |
|---|---|---|
| Head | Headset of Endless Standups | his headset |
| Neck | Pendant of Clear Comms | his microphone |
| Shoulders | Burden of the On-Call Pager | PagerDuty on-call at CTAIMA |
| Back | Throne of Lumbar Support | his chair |
| Chest | Hoodie of Remote Work | his hoodie |
| Wrist | Wrist Rest of Endurance | keyboard wrist rest |
| Hands | empty, to fill | |
| Waist | empty, to fill | |
| Legs | Sweatpants of the Daily Call | |
| Feet | Slippers of the Home Office | |
| Ring | Band of Vite | the Webpack-to-Vite migration |
| Trinket | Tome of Written Specs | spec-driven development with Claude Code |
| Main hand | Keyboard of Two Migrations | his keyboard |
| Off hand | Mouse of Pixel Precision | his mouse |

Coffee is a buff, not gear (his original idea put it in Hands; we moved it because players expect drinks as consumables). The hoodie moved from Shoulders to Chest for the same reason.

### 7.3 Tooltips

Each item's tooltip: name in its rarity color; "Item level" (a year, for example the year the skill started); slot and type; one or more green **Equip** lines that state real CV facts (for example "Equip: reduces build time by 94% (43 s to 2.6 s)"); a gold italic flavor line (a joke); and a "The real thing" line (model, and later an optional small photo).

### 7.4 Other tabs

- **Raids**: projects as raids, with milestones as bosses and a progress bar.
  - Cleared: Acteamo's two frontend migrations (AngularJS to Vue 2, Vue 2 to Vue 3), Twind's Inspections and Incidents module, and Lessonberg (built and live; no traction claims, see §5).
  - In progress: Apunterra, at 3 of 4 bosses. Web portal, Go backend and mobile app are down; the mobile app is in App Store review as of 2026-12-16; public launch is the last boss.
  - Bosses are data. Oleksandr will add later milestones, such as large features (warehouse management), as new bosses, so the progress bar has to handle the boss count changing.
- **Achievements**: CV accomplishments as achievements ("Build Time −94%", "Led a Party of 8", and so on).
- **Reputation**: languages as reputation bars: Ukrainian and Russian Exalted, English Revered, Spanish Honored.
- **Mounts and pets**: his machines as mounts; Lessonberg's mascot, Professor Whiskerstein, as a companion pet.

Each tab is its own static route (for example `/fantasy/raids`) so tabs are shareable and work without JavaScript.

### 7.5 Icons and art

- Launch: icons from **game-icons.net**, licensed CC BY 3.0. Download the SVGs into the repo (no hotlinking) and recolor them to fit. Attribution is per author: record author and source for each icon in the fantasy data, and render a credits list (footer or a credits page).
- Later: replace the signature items (headset, mic, keyboard, mouse) and the character portrait with painted icons made with AI from photos of his real gear, in one consistent style. Tooltips can show a small photo of the real item.
- The character art in the center is a placeholder at launch: a stylized silhouette, or his photo treated to match.

### 7.6 Phones, keyboard, assistive tech (required; WCAG is on his CV)

- Below roughly 900 px wide: the header stacks, the character art sits on top, slots become a two-column list, and the side panels move below.
- Every slot is a real button. Hover opens the tooltip on pointer devices. Focus plus Enter or Space opens it from the keyboard, Escape closes it, and tap opens it on touch devices (as a popover or a bottom sheet). Tooltip content is reachable by screen readers, not hover-only.
- Respect reduced motion. Glows and transitions are decoration only.

## 8. Contact

- A form (name, email, topic: full-time role, B2B contract, or other; message) that posts to a small **Vercel serverless function**. The function sends the message to his email through **Mailgun**, which he already uses for Lessonberg, with Reply-To set to the visitor's email.
- The form works without JavaScript: a plain POST, then a thank-you page. With JavaScript it is enhanced inline.
- Spam: a honeypot field plus basic rate limiting in the function.
- Fallback: his email address shown beside the form, lightly obfuscated against scrapers.
- A one-line privacy note under the form: what is collected, that it's used only to reply, and that nothing is stored beyond the email itself. This is GDPR, and he's in Spain.
- For now, Mailgun sends through Lessonberg's domain, `lessonberg.com`, rather than one of the site's own (decided on 2026-12-17), so the site needs no second Mailgun domain and no mail DNS records. The site uses a sending key of its own on that domain, which can be revoked without touching Lessonberg. The sender, `Site contact <contact@lessonberg.com>`, is seen only in his inbox, and Reply goes to the visitor. The cost: the form shares the domain's reputation and its suppression list with Lessonberg's mail, and depends on Lessonberg's Mailgun domain. Moving to the site's own domain later changes only `MAILGUN_DOMAIN`, `CONTACT_FROM_EMAIL` and the key, not the code.
- Copy: the button says **Send message**, and success says "Message sent. I'll reply within a day or two." Errors say what went wrong and offer the email address.

## 9. Approaches considered

1. **Astro with React islands: chosen.** Every page ships as static HTML. The fantasy sheet's interactive parts (tooltips, touch, keyboard) are React islands. Astro validates the content schema at build time. This gives the best Core Web Vitals for the least effort. Trade-off: Astro isn't on his CV, and React only shows in fantasy mode.
2. **Next.js, static export.** React end to end and recognizable to recruiters, but more framework than a four-page site needs, more JavaScript by default, and the form still needs a separate function.
3. **Vite + React with prerendering** (for example React Router's prerender mode). His home turf and full control, but more hand-built plumbing: routes, page titles and meta tags, images, PDF.

Dropped: Vue or Nuxt (his CV leads with React and he's targeting React roles); a plain single-page app (hurts LCP and SEO, contradicting the CV).

Record the choice as an ADR in the repo (`docs/adr/0001-astro-with-react-islands.md`). ADRs are on his CV, and hiring managers open repos.

## 10. Technical decisions and budgets

- **Stack**: Astro, React for islands, TypeScript strict.
- **Hosting**: Vercel, on his existing Hobby account, as a new project next to Apunterra (Hobby allows 200 projects and includes functions and custom domains). The GitHub repo must be under his **personal** account, because Hobby can't connect repos owned by a GitHub organization. The repo is public; it's a work sample.
- **Domain**: **`oleksandr-usenko.com`**. It was available on 2026-12-16 and matches his LinkedIn handle. He buys it before launch, and phase 1 launches on it, so canonical URLs, Open Graph, the sitemap, JSON-LD and the PDF's links all use the final address from day one. During development the `*.vercel.app` preview address is fine.
- **Performance budgets** (mobile, Lighthouse lab): Performance, Accessibility, Best Practices and SEO all ≥ 95 on `/`, `/cv` and `/fantasy`; LCP ≤ 1.5 s; CLS ≤ 0.05. `/` and `/cv` ship no framework JavaScript beyond the optional contact-form enhancement. On `/fantasy`, the island's own code stays at or under 30 KB gzipped, **excluding** the React runtime, and total JavaScript on the page stays at or under about 100 KB gzipped. React stays: fantasy mode is where React shows (call made during review, §14).
- **Fonts**: self-hosted, subset, `font-display: swap`, the hero face preloaded.
- **Images**: the portrait goes through Astro's image pipeline (AVIF or WebP, explicit sizes). The committed file is a square crop of his photo, at most 1024 px, with its file details stripped, its green background toned down to sit on the dark base. The covers' artwork (Slotly, the Professor) goes through the same pipeline and loads lazily; the committed files carry no file details.
- **Motion**: animations run only under `prefers-reduced-motion: no-preference`; reduced motion also cuts the short transitions, a button's press and a cover's shadow, to nothing. A cover waits on its first frame, plays on hover or keyboard focus, never by itself, and runs back when the mouse or the keyboard leaves, so it never jumps. Where none can play (a phone or a tablet, reduced motion, no JavaScript) it is the finished picture. What starts by itself ends within 5 s and never loops (WCAG 2.2.2).
- **SEO and sharing**: page titles and descriptions, Open Graph images (one for `/`, and one for `/fantasy` that shows the character sheet, since that's the page people share), Person structured data (JSON-LD), sitemap.
- **Analytics**: cookieless only, so no consent banner is needed. Vercel Web Analytics is the default candidate if its Hobby tier covers it; the builder confirms that.
- **Quality**: typecheck, unit tests for the data schema and the fantasy-to-fact mapping, end-to-end tests for the contact form and fantasy keyboard navigation, automated accessibility checks (axe), and a Lighthouse CI run with the budgets above.

## 11. Phases

**Phase 1: ship fast (he's available now).** `/`, `/cv` plus the PDF, contact form, SEO and sharing, deployed. The Formal | Fantasy switch is hidden. Skill tags keep their depth-colored edges, listed by depth.

Phase 1 go-live requires all of these:
- The domain is bought and connected.
- The §10 quality checks pass in CI.
- The headline is confirmed. (Done on 2026-12-16, with the project facts and the case-study copy.)
- If the portrait photo isn't ready, the gold ring shows a monogram ("OU") instead, never a placeholder label.

(Calls made during review, §14.)

**Phase 2: fantasy mode.** `/fantasy` with all tabs, game-icons.net icons and credits, the phone and keyboard behavior from §7.6, and its own Open Graph image. Then the switch appears on `/`.

**Later.** Painted icons for the signature items, real item photos in tooltips, character art, and maybe more languages.

## 12. Content Oleksandr still provides

- A portrait photo. (Done on 2026-12-19, in the hero's ring.)
- Real gear: headset, mic, keyboard, mouse and chair models; machines for Mounts; items for the two empty slots; approve or rename item names.
- Buy `oleksandr-usenko.com` (done) and add Vercel's DNS records. The contact form needs no mail records (§8).
- Later Apunterra milestones, whenever he wants to add them.

## 13. Left to the builder

- Project layout, component breakdown, and schema format (content collection or TS module).
- Where PDF generation runs, within the §6 requirements.
- Rate-limiting mechanism and honeypot details.
- Exact responsive breakpoints and the tooltip implementation (popover vs dialog), within §7.6.
- Which game-icons.net icons to use for each slot.
- Case-study copy, drafted from the CV. Oleksandr accepted it on 2026-12-16.

## 14. Calls made during review (Claude's, for Oleksandr to check)

- The mockups are direction, not pixel specs. No separate design phase; Oleksandr reviews the built pages.
- The PDF is A4, at most two pages, with the same bullets as the site.
- The fantasy JavaScript budget excludes the React runtime: 30 KB gzipped for the island's code, about 100 KB gzipped in total.
- Phase 1 goes live only when the domain is connected, the quality checks pass and the headline is confirmed. A monogram stands in for a missing photo.
- The design docs (`docs/superpowers/`, `docs/design/`, `docs/adr/`) go into the public repo. His CV highlights spec-driven development, and a public spec is evidence of it. This was Claude's call, and Oleksandr kept it before the first push (launch runbook §1).

## 15. Before the first public push

Done on 2026-12-17, before `main` was first pushed (launch runbook §1).

- Remove the local file path to the source CV from §4 and from the phase 1 plan, and from git history: the commits that first added them held it.
- Check that no file in the repo or its history contains the phone number. That includes the source CV PDF, which must never be committed.
- Re-read the docs for anything that shouldn't be public: placeholders, unconfirmed claims, private notes.
- Re-read `CLAUDE.md` and `.claude/rules/` the same way: they are public too.
- Make sure the repo is under his personal GitHub account (§10).

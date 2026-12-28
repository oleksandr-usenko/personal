# Personal website: design

Date: 2026-12-16. Status: approved by Oleksandr on 2026-12-16, and kept in step with the code since. §7 was updated on 2026-12-19 with his real gear, and he approved it the same day, Claude's fills (§7.2, §14) included.

## 1. Intent

Oleksandr Usenko is a senior frontend engineer (React, TypeScript, Vue; 10+ years) based in Valencia and available immediately. He wants a personal website that does one job: **get recruiters and hiring managers to contact him**, for a full-time role or a temporary B2B contract. ("Freelance" here means B2B contract work with the same profile as a job, so there is one audience, not two.)

The site has a second layer that shows his hobby, World of Warcraft: a **fantasy mode** where he is a character on an MMO character sheet. His desk gear fills the equipment slots, his machines are mounts and his projects are raids. That mode is the thing people remember and share; it must never cost him a contact. Since 2026-12-25 it is for fun alone: the character on it is a game character, not a second telling of the CV, and it isn't aimed at recruiters (§7, §14).

The site is itself a work sample. His CV claims Core Web Vitals work, bundle-size work and WCAG accessibility, and a technical reader may open devtools or the GitHub repo. The site has to live up to those claims.

## 2. Goals, non-goals, anti-goals

**Goals**
- A visitor knows within seconds who he is, what he builds, that he's available, and how to contact him.
- Contact is one click away on every page, in every mode.
- One source of truth for CV facts, rendered on the site, the CV page and its PDF. Fantasy mode reads from it only what is real there: the name, the availability, the contacts and the projects as raids.
- Near-perfect performance and accessibility (budgets in §10).
- Fantasy mode is fun and polished, and states nothing about Oleksandr that a visitor should take for fact, the raids aside. (Until 2026-12-25 it was to carry real CV information inside the joke.)

**Non-goals (for now)**
- Blog, CMS, admin interface.
- Languages other than English. Spanish and Ukrainian came later, with a spec of their own: the translations spec.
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

Header on `/`: Portfolio, Experience, Skills, Contact, a **CV** link, and a **Formal | Fantasy** switch (phase 2 only, §11), all in one framed bar (§14).

The `/cv` link is what he puts on job applications and LinkedIn when he wants the most formal first impression.

**Mockups** live in [`docs/design/mockups/`](../../design/mockups/):
- `site-armor-off.png`: direction C, the look of `/`.
- `cv-swiss-grid.png`: direction A, the screen look of `/cv`.
- `fantasy-sheet.png` and `fantasy-sheet-tooltip-fixed.png`: the character sheet. The second has the tooltip placed correctly, over the keyboard and clear of the right-hand column.
- `formal-directions.html` and `fantasy-sheet.html`: the HTML behind them, for exact tokens. Their copy is the first draft: where it differs from `src/data/cv.ts`, the data wins (the headline changed when Oleksandr confirmed it, and the strip of proof numbers and the work projects' names went in his content corrections of 2026-12-18). These are fragments that were rendered inside a preview frame, so they don't stand alone. `formal-directions.html` also contains direction B, "Engineer datasheet", which was **not** chosen. The fantasy mockup's slots, gear and names are a first draft too: §7.2 wins.

The mockups set the direction, layout, tokens and copy tone. They are not pixel specs, and there is no separate design phase: Oleksandr reviews the built pages (call made during review, §14).

Decision history: Oleksandr first proposed three switchable modes (official, default, fantasy). We agreed instead to give each look its own job, because visitors can't tell "official" from "default" and the people who'd need "official" wouldn't look for it. He accepted this as "let's see how it goes; easy to change".

## 4. Content model

One typed data source for CV facts, validated against a schema at build time (Astro content collections with Zod, or a typed TS module; builder's choice). It holds:

- Identity: name, role line, location and timezone, availability ("Available now", open to full-time and B2B contracts), email, LinkedIn URL, GitHub URL. **No phone number in the data at all.**
- Headline (confirmed by Oleksandr on 2026-12-16): "Senior frontend engineer. Ten years building B2B products, seven of them owning the frontend architecture, and I ship whole products on my own."
- Experience: Apunterra since August 2025, as a product of his own (since 2026-12-28, §14), then CTAIMA, Datacave AG (Acteamo), Cleveroad, Computools, the jobs with dates, stack and bullets exactly as in the CV (`Oleksandr_Usenko_Resume.pdf`, December 2026). The source PDF stays on Oleksandr's machine. Transcribe its content into the data **without the phone number**, and **never commit that PDF** to the repo. The only PDF in the repo or on the site is the one generated from `/cv`.
- Projects: four, each named after its product and linking to its site: Apunterra and Lessonberg, built alone (his role on both: sole owner and developer), then Twind (at CTAIMA) and Acteamo (at Datacave AG), the products he worked on in his jobs. On Twind he built the Inspections and Incidents module alone and worked on many of its other modules as part of the team.
- Skills with a depth tier (core, strong, working). This drives the colored edge on skill tags (§5).
- Project milestones (phase 2), each done or not, worded from facts already here. Fantasy mode shows them as raid bosses (§7.4).
- Numbers, each inside the role bullet or project text it belongs to, never in a strip of their own on `/` and `/cv` (Oleksandr found a strip of metrics out of place, 2026-12-18). Fantasy mode restates none of them; until 2026-12-25 its achievements and its Attributes panel did (§14). The numbers: build time 43 s to 2.6 s (94%), initial JS chunk −30% (1.3 MB to 0.9 MB), LCP 1.7 s to 1.1 s, teams of 5 to 8 led, about 50 screens built, about 100 client companies.
- Education (Master's in Applied Mathematics, 2015) and languages (English C1, Spanish B1, Ukrainian and Russian native).

Fantasy mode has data of its own: item names, slots, rarities, levels, stats, flavor, statistics, achievements, reputation, real-item details and icon references. It is a game character's and doesn't follow the CV. Only the raids are **keyed to the CV data**: a boss names a project's milestone, and if that milestone or its project is removed, the build fails, naming the boss.

## 5. Main site (`/`)

**Look (chosen from mockups as direction C, "armor off")**
- Palette: base `#22253A` with a soft radial glow toward `#34305A`; surface `#2C3049`; text `#ECE6D8`; muted `#A9A6B8`; gold accent `#D9B45A`; "available" green `#7BD88F`. Skill-depth edges: core `#FF8A3D`, strong `#A970FF`, working `#4C9BFF`.
- Type: Cormorant Garamond (name and headings), Karla (body). Self-hosted and subset.
- Dark only.

**Sections, in order**
1. Hero: portrait in a gold ring that draws itself once on load, name, headline, availability line with a green dot, **Write to me** (scrolls to or opens contact) and **Download CV (PDF)**, then skill tags with depth-colored edges. There is no legend: Oleksandr had it removed on 2026-12-22, accepting that nothing visible then names a tag's tier (WCAG 1.4.1). The tags are listed by depth, core first, which only hints at it, and each exposes its tier as text to assistive tech.
2. Portfolio (called Projects until 2026-12-22; the data still says projects): four big tiles without a box, two to a row and one on a phone (Oleksandr's choice, 2026-12-22; they were case studies in a list, which told his work at Datacave AG and CTAIMA a second time beside Experience). Each one: a large 16:10 cover, the name, his role, what the product is, the stack, and a link to the product's site, which opens in a new tab like every link to another site and which the cover opens too. Only a side project's tile says what he built and carries a status line, saying where it stands; what he did on Twind and Acteamo is in Experience. A cover is a small drawn scene of what the product does, with the product's own character where it has one: Slotly for Apunterra, Professor Whiskerstein for Lessonberg. Twind's and Acteamo's are original drawings with invented names: no logo, screenshot or client data of an employer. A scene is decoration, hidden from assistive tech. It waits on its first frame and plays when the mouse stays on the cover or the keyboard reaches the tile's link, never by itself and never on a touch (Oleksandr's choices, 2026-12-22: motion nobody asked for can annoy, and a scene that waited on its last frame jumped when it set off). Apunterra and Lessonberg first: both are whole products shipped solo, which is the second half of the headline (confirmed: both repos contain only his commits).
   - **Apunterra**: an online booking platform for beauty and wellness services, made of a React web portal, a React Native mobile app and a Go backend. Live since 2026-12-24, when the mobile app went on the App Store; it isn't in the EU's App Store yet, and the status line says so.
   - **Lessonberg**: a workspace for language tutors, built around its homework generator (AI-generated exercises with answer checking), with a lesson calendar and file storage since; four interface languages. The homework generator is still its main purpose and comes first. It's live and free to use, but hasn't been promoted. Present it on what was built, never on traction: no user counts and no "used by tutors" phrasing.
3. Experience: the four jobs, condensed to their first four bullets, and above them Apunterra, with its dates, title and stack but no bullets, because its tile tells what was built. The numbers stay in the bullets. A career line runs down the roles and fills as the reader scrolls.
4. Skills, languages, education.
5. Contact (§8).
6. Footer: email, LinkedIn, GitHub, CV link, privacy note for the contact form.

## 6. CV page (`/cv`)

**Screen look (chosen from mockups as direction A, "Swiss grid")**: white `#FFFFFF`, ink `#000000`, grey `#6B6B6B`, red `#E30613`; Hanken Grotesk; a strict grid with a huge name and a narrow facts column (availability, open to, based in, main stack).

"One-page CV" means one **web** page. The printed PDF is **A4** (he's in the EU, targeting EU and international teams) and may run to **two pages**, like the current CV. It uses the same full bullets as the site; there is no shortened variant (call made during review, §14). The PDF test checks the paper size and that it is at most two pages.

Its sections are Summary, Experience, Portfolio, Skills, Education and Languages. Portfolio is the home page's word, on the page and in the PDF (Oleksandr's choice, 2026-12-22). Apunterra is under Experience, with its link, its status line and every bullet, so Portfolio lists Lessonberg alone.

**Print and PDF**: the print stylesheet is a separate **single-column** layout in plain reading order, close to the current CV PDF. Applicant tracking systems extract text in order, and a printed multi-column grid would scramble it. The site's "Download CV (PDF)" serves this PDF, which has no phone number.

The PDF is generated from `/cv` with a headless browser, so it can never drift from the data. Requirements: it is regenerated whenever the data changes, and a test extracts its text and checks the reading order (name, then summary, then experience in order). Where generation runs (Vercel build, CI, or a local script plus a "PDF is current" check) is the builder's call, because a browser may not be available in Vercel's build image.

## 7. Fantasy mode (`/fantasy`)

The sheet is a game character, for fun: Oleksandr decided on 2026-12-25 that it doesn't have to match him. So its class, levels, stats, statistics, achievements and reputation are invented, and nobody has to keep them true. What is real on it: the name, the guild tag and the call to action (his availability), the contact panel, the raids with their links, the makes and models of the gear and the machines, and the pets. `/`, `/cv` and the PDF are where the facts are, and they stay exact.

### 7.1 Layout (approved as a first iteration from the mockup)

- Top: one framed bar as wide as the sheet, with the tabs (Character, Raids, Achievements, Reputation, Mounts and pets) and, at its right end, the Formal | Fantasy switch. Oleksandr chose it on 2026-12-25 from three sketches, for the home page too, because the switch alone in the window's corner looked careless (§14).
- Header: name; `<Looking for Guild>` in green (his availability, in character); "Level 99 Keyboard Warrior, Refactoring specialization. Realm: Localhost"; a buff, "Flask of Espresso: focus +20% for 1 hour".
- Call to action: **Invite to guild**, one button. It leads to a "Guild invite" panel on the fantasy page itself, always visible at the foot of every tab: the site's contact form in the sheet's look (§8). Oleksandr chose this on 2026-12-19 over sending visitors to the home page's form, for the sake of the experience. Until 2026-12-25 "Invite to group" stood beside it for B2B contracts, and each call picked its own topic in the form. Both opened the same form, so Oleksandr chose to keep one, leave the topic to the visitor, and let the panel's intro speak of a guild only.
- Switching modes: the **Formal | Fantasy** switch is a link between a home page (each language has one, and from the sheet it leads back to the visitor's: translations spec §4) and `/fantasy`, so it works without JavaScript. It shows only on the home pages and the fantasy pages, the pages that opt into the haze, so every press of it plays the haze. Switching plays the "golden haze", which Oleksandr picked on 2026-12-19 from a throwaway prototype of three effects (a blur dissolve, a portal opening from the switch, and this):
  - It is a cross-document view transition, in CSS (`@view-transition`), with no animation code. Only the home pages and the fantasy pages opt in, in their own styles, never in the stylesheet a home page shares with `/contact/sent` and the 404 page.
  - Into fantasy: the leaving page goes to `blur(22px) sepia(.9) saturate(1.8) brightness(1.9)` and opacity 0 over 550 ms (ease-in), in front of a gold radial glow (`#f6dc8e` at the center, through `#b8954a`, to the base), which fades to the base at the screen's edges too, where the blurred page thins out and would show it as a gold rim. The arriving page comes in from the same filter over 650 ms (ease-out), starting 300 ms in.
  - Back to formal: a 450 ms blur fade with a hint of gold.
  - The first play: a browser that has never drawn the sheet has to compile what the sheet and the haze are drawn with, and the haze would lose its first half to that. So two things happen around it, which Oleksandr chose on 2026-12-22 from the variants built for him. The hold: the haze waits at its start until the sheet's first frame is on screen, 600 ms at most, with the arriving page drawn meanwhile too faint to see. The warm-up: when the pointer or the keyboard reaches a link to fantasy mode on the home page, or is on one when the warm-up's script comes, after the first paint (ADR 3), two frames show a small sample of what the sheet and the haze are drawn with, just as faint. Neither changes the values above, and neither happens under reduced motion.
  - The switch keeps its place through it (its own `view-transition-name`).
  - Under reduced motion there is no effect: the page simply switches, as every transition on the site turns off then. Browsers without cross-document view transitions, or without JavaScript, switch pages the same way.
  - Only a switch between modes plays it; every other navigation skips the transition (`/` to `/cv` or to `/contact/sent`, one home page to another, a 404), except that moving between fantasy tabs may get a quick crossfade. The arriving page decides, so every home page and every fantasy page carry a few lines of inline script in the `pagereveal` event that check where the visitor came from (`navigation.activation`, or `document.referrer` in browsers that lack it, skipping the transition when unsure, since the referrer is stale after Back) and skip or label the transition, within their JavaScript budgets. The page being left runs the same script and skips first when nothing will play, so a page that doesn't opt in, such as `/cv`, logs no error for a transition it can't handle.
- Character tab: a "paper doll" of 18 slots (eight down each side of the character model, main hand and off hand underneath; a shirt, a tabard, two rings and two trinkets, as players expect) plus a side column with Attributes and Raid progress.
- Attributes: what the gear adds up to, each stat of §7.3 with its total, the four main ones beside the four secondary ones. Under them, below a heading of their own, "Statistics", five the character has collected: Bugs slain 9,001, Bugs summoned 9,002, Friday deploys "Never again", Meetings survived "Barely", Browser tabs open "Lost count". Until 2026-12-25 that place held six of the CV's numbers, under "From the CV", which Oleksandr found awkward on a page for fun.
- Visual tokens: base `#1B1E33` with a radial glow, panels `#23263F`, gold frame `#B8954A`/`#D9B45A`, parchment text `#E9E2CF`. Rarity: legendary `#FF8A3D`, epic `#A970FF`, rare `#4C9BFF`, uncommon `#3FD06B`. Type: Cinzel for names and headings, Karla for body.

The paper-doll arrangement is a convention shared across RPGs and is fine to use. What must be original: icons, frame art, textures, fonts, logos, and names. Never use "Armory" or any Blizzard asset.

### 7.2 Gear (Oleksandr gave the real items and approved Claude's fills on 2026-12-19)

| Slot | Item (display name) | Rarity | Item level | The real thing | Stats (§7.3) |
|---|---|---|---|---|---|
| Head | Headset of Endless Standups | Epic | 466 | SteelSeries Arctis Nova Pro, mic built in | +27 Leadership, +18 Focus |
| Neck | Locket of Recorded Decisions | Rare | 450 | none: abstract, like the pager | +23 Architecture, +13 Quality |
| Shoulders | Burden of the On-Call Pager | Rare | 437 | none: abstract | +18 Engineering, +14 Quality |
| Back | Throne of Lumbar Support | Rare | 443 | Hator Arc | +20 Leadership, +14 Focus |
| Chest | Hoodie of Remote Work | Uncommon | 416 | none named | +12 AI Workflow, +10 Multitasking |
| Shirt | Checkered Shirt of Design Patterns | Rare | 440 | the shirt in his photo | +19 Engineering, +13 Quality |
| Tabard | Tabard of the Unclaimed Guild | Uncommon | 413 | none: abstract | +11 Leadership, +10 Multitasking |
| Wrist | Wrist Rest of Endurance | Uncommon | 413 | none, abstract (he doesn't use one) | +11 Engineering, +9 Quality |
| Hands | Grip of the Upright Mouse | Epic | 473 | Logitech MX Vertical | +29 Architecture, +18 Focus |
| Waist | Belt of Business Casual | Uncommon | 410 | the belt in his photo | +10 Leadership, +8 Focus |
| Legs | Sweatpants of the Daily Call | Uncommon | 413 | none named | +11 AI Workflow, +9 Multitasking |
| Feet | Slippers of the Home Office | Uncommon | 416 | none named | +12 Engineering, +10 Multitasking |
| Ring 1 | Soulbound Band | Legendary | 777 | his wedding ring | +77 to all attributes, "Passive: permanent positive morale" (his idea) |
| Ring 2 | Band of Vite | Epic | 463 | none: abstract | +26 Architecture, +20 Performance |
| Trinket 1 | Rubber Duck of Debugging | Rare | 443 | a rubber duck | +20 AI Workflow, +15 Quality |
| Trinket 2 | Spectacles of the Long Session | Epic | 470 | his screen glasses | +28 Engineering, +20 Performance |
| Main hand | Keyboard of Two Migrations | Legendary | 496 | SteelSeries Apex Pro | +42 Engineering, +24 Performance |
| Off hand | Tome of Written Specs | Legendary | 496 | none: abstract | +42 AI Workflow, +24 Quality |

**What's his and what's Claude's.** Oleksandr gave: the headset (its mic is built in, so there is no separate mic item), the Apex Pro, two mice (a Razer DeathAdder V3 Pro and the MX Vertical), the Hator Arc, the three machines (§7.4), the wedding ring ("may be used too"), the tome as an off hand rather than a trinket, a rubber duck ("for instance") and his screen glasses. He left Hands and Waist open. Claude's fills, which he approved on 2026-12-19 (§14): the mouse in Hands and the belt in Waist, the MX Vertical as the work mouse (the DeathAdder V3 Pro appears in its flavor line, as the raid-night swap), the wrist rest, the Neck item, the name "Soulbound Band", the glasses as a trinket, and every rarity. The stats came on 2026-12-24 (§7.3), and so did the shirt and the tabard, Claude's fills after he asked for as many items on the left as on the right (§14). The item levels are Claude's, from 2026-12-25. Names the first draft had and he didn't change stay.

Coffee is a buff, not gear (his original idea put it in Hands; we moved it because players expect drinks as consumables). The hoodie moved from Shoulders to Chest for the same reason. The mouse left the off hand for Hands, where the hand rests on it, which frees the off hand for the tome.

### 7.3 Tooltips

Each item's tooltip, top to bottom:
- Its name in its rarity color, with the rarity in words too (color never carries meaning alone, WCAG 1.4.1).
- "Item level": a game's number, written in the data for every item and higher on a rarer one: 410 to 416 on uncommon gear, 437 to 450 on rare, 463 to 473 on epic, 496 on the two legendary weapons. Within a rarity it follows the main stat's points. The wedding ring's is 777, beside its +77. Until 2026-12-25 it was the start year of the role behind the item, and four items had none.
- Slot and type.
- Two green **stats**, "+42 Engineering" and the like, a main one and then a secondary one. Until 2026-12-24 an item had "Equip" lines that stated a CV fact in a sentence; Oleksandr found that they read badly on an item and asked for a short list of stats with points allocated to them. The stats state no fact: until 2026-12-25 each cited the CV entry behind it.
  - The main stats are Engineering, AI Workflow, Architecture and Leadership; the secondary ones are Quality, Performance, Focus and Multitasking. Engineering isn't called Frontend, since he expects to work full stack.
  - The legendary keyboard and tome carry Engineering and AI Workflow, and Multitasking is on uncommon items only. That allocation comes from Oleksandr's rule of 2026-12-24, the rarer the item the better he knows what it adds to; it stays as the game's, and the page doesn't explain it.
  - The number is the game's, higher on a rarer item, and claims nothing. The totals in the Attributes panel are derived from the gear.
  - The wedding ring adds 77 to every stat instead, and has a passive effect, "permanent positive morale".
- On the two trinkets, a third green line, what the trinket does on use: "Use: turns your question into its own answer. (1 min cooldown)" on the duck, "Use: reveals hidden whitespace for 15 sec. (2 min cooldown)" on the glasses. A joke, like the flavor. It is text only; nothing on the page can be used.
- A gold flavor line in quotation marks, set upright: the site's fonts have no italic face, and adding one would change `/`'s font files. A joke, never a fact.
- The make and model of the real object, on a line of its own without a label, only for one he named that has them: the headset, the chair, the mouse and the keyboard. For the rest the type says enough ("Wedding ring", "Belt"). Later, an optional small photo.

Nothing on the sheet calls him "he" or "his", and nothing is labelled "The real thing": Oleksandr found both odd on his own page (2026-12-24). No item, achievement or faction names Oleksandr, and the Guild invite speaks as "me". The one real person named is in the tower mount's joke (§14).

**What is checked.** Nothing here is held to the CV data but the raids (§7.4). The unit tests pin the copy as this section has it, and hold what it may never say: no phone number, no claim about how many people use Apunterra or Lessonberg (§5), nothing of Blizzard's, no "he", and no character the fonts lack. A new title or faction is also looked up by hand, so that it isn't the name of an achievement or a quest in Blizzard's games: no test can know that.

### 7.4 Other tabs

- **Raids**: projects as raids, with milestones as bosses and a progress bar. Each raid links to its product's site, as the home page's projects do (§5).
  - Cleared: all four. Acteamo, Twind and Lessonberg (built and live; no traction claims, see §5), and Apunterra since its public launch on 2026-12-24, when its mobile app went on the App Store.
  - Bosses are milestones, and milestones are facts: each project in `cv.ts` gets an ordered list of them, each done or not, worded only from what `cv.ts` already says, never a new claim (Lessonberg gets no traction boss, §5). Fantasy data may give a boss an in-character name, keyed by its milestone.
  - Acteamo is one raid; its two migrations and the move to Vite are its bosses. All are down: Acteamo (AngularJS to Vue 2, Vue 2 to Vue 3, Webpack to Vite), Twind (the module's Architecture Decision Record, the module itself, the bundle and LCP cut), Lessonberg (the Vue 3 app and Hono API, four interface languages, live), Apunterra (web portal, Go backend, mobile app, public launch).
  - Oleksandr will add later milestones, such as large features (warehouse management), as new bosses, so the progress bar has to handle the boss count changing.
- **Achievements**: ten jokes about the work, each a title and what it took, and none of them Oleksandr's record:
  - It Works on My Machine: Ship the machine.
  - Purr Review: Get a commit approved by a cat.
  - Haste Capped: Finish a build before the coffee is poured.
  - Party of One: Hold a daily standup alone. Run over time.
  - Archaeologist: Blame a line of code. Find your own name.
  - Migratory Season: Migrate to the new version. Hear about the next one on the way back.
  - Friday Night Raid: Deploy on a Friday, and live to tell.
  - Dead Center: Center a div on the first try. Screenshot required.
  - Silent Reader: Read the documentation before asking. Tell no one.
  - Keeper of Tabs: Close the browser. Mourn 42 open tabs.
- **Reputation**: eight factions of a working day, one for each of the bar's eight ranks, each standing with a note on the line under the faction: Coffee, Exalted (the feeling is mutual); The TypeScript Compiler, Revered (annoyingly, it is usually right); Stack Overflow, Honored (closed as a duplicate); Orpheus the Cat, Friendly (while the bowl is full); The Sun of Valencia, Neutral (seen through a window); Legacy Code, Unfriendly (it was here first); Merge Conflicts, Hostile (both sides were right); Internet Explorer, Hated (at war since version 6). Until 2026-12-25 it showed the spoken languages, which are on `/` and `/cv`.
- **Mounts and pets**: his machines as mounts, each tooltip with its specs in one short line: "Core i9-12900K, RTX 3080, 128 GB of RAM", "MacBook Pro M6, 32 GB", "PS5 Pro on a 55-inch OLED". The names are Claude's, approved by Oleksandr (§14). The machines in full, for the pictures:
  - Armored Tower of 128 Gigabytes: his desktop, a Core i9-12900K with an RTX 3080, 128 GB of RAM and six SSDs (7.75 TB in all) on an ASUS ROG Strix Z690-F, with a 34-inch Samsung ultrawide.
  - Obsidian Notebook of the Road: a MacBook Pro M6 with 32 GB, in space black ("Silver" until 2026-12-24, when Oleksandr corrected its color; "Obsidian" is Claude's word).
  - Couch Strider of Leisure: a PS5 Pro on a Philips 55-inch OLED (55OLED854), for fun.
  - Three companion pets, each shown in a portrait: Lessonberg's mascot, Professor Whiskerstein (a grey cat in a scholar's robe, from Lessonberg's own portrait art); Apunterra's mascot, Slotly the Sloth (from its logo art); and Orpheus, his real cat (from a photo of his). Oleksandr added Slotly and Orpheus on 2026-12-19 and sent the photo on 2026-12-24. Their committed images get the portrait's guard: no metadata and a size cap.

Each tab is its own static route (for example `/fantasy/raids`) so tabs are shareable and work without JavaScript.

### 7.5 Icons and art

- The icons are painted. Each item, the buff and each mount has a picture of its own: a 3D model built for this site and rendered with a painted finish, on a dark backdrop that glows in the item's rarity color (the sheet's gold for a mount, green for the buff). Oleksandr picked the style from samples on 2026-12-24, "for now", so each icon is one file, `src/assets/fantasy/icons/<id>.webp`, and a new picture replaces it with no other change. The mounts tab's centrepiece is a horseshoe, a cut-out with no backdrop at about two thirds of its strength, so it sits behind the names beside it; the tooltips that open over it are opaque.
- They are the site's own work, so nothing is credited. The models and the renderer stay out of the repo; the rendered files are committed with the portrait's guard: no metadata, 256 px square and under 24 000 bytes, the horseshoe 624 px and under 60 000. No picture shows a brand's logo, and nothing of Blizzard's.
- The page frames a picture: a slot's border in its rarity color, its ring and its glow are CSS, and the picture fills the frame up to the border. The backdrop's color is in the file, so an item whose rarity changes needs a new picture.
- Until 2026-12-24 the icons were game-icons.net's glyphs (CC BY 3.0), recolored at build and credited per author in the fantasy pages' footer and on the social image. All were replaced, so the credits went with them.
- Later: tooltips can show a small photo of the real item.
- The character model in the center is his portrait photo (the one in the hero ring), at the full length it was taken: standing, facing the camera, framed from the head to mid-thigh, cut out from its background and color-graded toward the sheet's palette: his skin keeps its natural color, his clothes are a cool slate, lit the same on both sides, and the lower edge fades out. The light behind him leaves a thin rim in the sheet's gold on his crown and on both shoulders, as strong on one as on the other and gone by the upper arm, so neither sleeve has anything warm on it. He stands on the panel itself, with no box behind him: a soft gold light is all there is, and it has faded out by the edges of the space he stands in (Oleksandr saw a darker square there and asked for a solid background, 2026-12-24; keeping the light is Claude's call). He wears a blazer while his gear says hoodie and sweatpants, so a label under the model reads "Appearance: interview transmog" (in MMOs, transmog changes how gear looks without changing the gear).
- The builder makes the cutout on his machine from his copy of the original, never by uploading the photo to an online service. The photo is his to show altered, with no credit (Oleksandr confirmed on 2026-12-22). The cutout came out clean the same day, so the stylized silhouette that stood in for it is gone. Only the background, the framing, the color and the light change: his face and body are never retouched or reshaped, and the rim of light is the only thing added.
- The committed cutout gets the portrait's guard: no metadata and a size cap, checked by a test like `portrait.test.ts`. It is a truecolor PNG with alpha, because a palette made his skin look grainy, under 800 000 bytes and at most 1 004 px tall, which gives a double-density desktop two pixels for each of the 272 the page shows him at; visitors only get the small WebPs the image pipeline makes from it, the largest, meant for that desktop, at a higher quality than the rest, so his skin keeps its texture. The 8 MB original never enters the repo; Oleksandr keeps his copy to hand in case the cutout is made again.
- The recipe, so that a next cutout matches this one:
  - Crop the photo to him and mask him with `rembg` 2.0.69 and its `u2net_human_seg` model. Matte the edge from that mask with PyMatting, which `rembg` installs: closed-form alpha in a band around the outline, wider at the hair, and its estimate of the foreground's own color, so that none of the background stays in the edge.
  - Hold green to the stronger of red and blue, which removes what the greenery behind him reflected on his edges. Even out the light on the blazer, which the sun lit from one side, and bring the sunlit patches down to the cloth's own tone. Then cool the clothes and darken the figure slowly toward the legs.
  - Add the rim last, as a layer of its own. Its strength comes only from how near a pixel is to the outline, which way that outline faces and how high on him it is, with only the weave of the cloth and the strands of hair showing through it. Taken from the photo's brightness, it would come out stronger on the sunny side.
  - Fade the last 8% of the height. Scale with the color multiplied by the alpha, then clear the color of every clear pixel, and save without metadata.
  - Look at both shoulders and both sleeves on the page, at its own size and at three to five times that. A warm band beside the cool cloth looks like a leftover of the cut, not like light.

### 7.6 Phones, keyboard, assistive tech (required; WCAG is on his CV)

- Below roughly 900 px wide: the header stacks, the character art sits on top, slots become a two-column list, and the side panels move below.
- Every slot is a real button. With a mouse, hover shows the tooltip beside the cursor, and it follows the cursor, which WCAG 1.4.13 doesn't allow for (§14); a click pins it beside its slot. Focus plus Enter or Space opens it from the keyboard, Escape closes it, and tap opens it on touch devices (as a popover or a bottom sheet). Tooltip content is reachable by screen readers, not hover-only.
- Respect reduced motion. Glows and transitions are decoration only.

## 8. Contact

- A form (name, email, topic: full-time role, B2B contract, or other; message) that posts to a small **Vercel serverless function**. The function sends the message to his email through **Mailgun**, which he already uses for Lessonberg, with Reply-To set to the visitor's email.
- The form works without JavaScript: a plain POST, then a thank-you page. With JavaScript it is enhanced inline.
- Spam: a honeypot field plus basic rate limiting in the function.
- Fallback: his email address shown beside the form, lightly obfuscated against scrapers.
- A one-line privacy note under the form: what is collected, that it's used only to reply, and that nothing is stored beyond the email itself. This is GDPR, and he's in Spain.
- For now, Mailgun sends through Lessonberg's domain, `lessonberg.com`, rather than one of the site's own (decided on 2026-12-17), so the site needs no second Mailgun domain and no mail DNS records. The site uses a sending key of its own on that domain, which can be revoked without touching Lessonberg. The sender, `Site contact <contact@lessonberg.com>`, is seen only in his inbox, and Reply goes to the visitor. The cost: the form shares the domain's reputation and its suppression list with Lessonberg's mail, and depends on Lessonberg's Mailgun domain. Moving to the site's own domain later changes only `MAILGUN_DOMAIN`, `CONTACT_FROM_EMAIL` and the key, not the code.
- Copy: the button says **Send message**, and success says "Message sent. I'll reply within a day or two." Errors say what went wrong and offer the email address.
- **Fantasy mode's form** (§7.1): the same form in the sheet's look, as a "Guild invite" panel on every fantasy page, posting to the same function with the same checks, honeypot and rate limit.
  - Its headings are in character. The field labels, the privacy note and the error messages stay in plain words, so nobody misreads them. The button says **Send invite**, and success says "Invite sent. I'll reply within a day or two."
  - With JavaScript, the call to action scrolls to the panel and focuses the name field, leaving the topic as it is, and the form sends inline.
  - Without JavaScript, the call to action is a link to the panel, the topic starts at full-time role (visible and changeable), and a post lands on fantasy-styled result pages (`/fantasy/sent`, and an error page to match).
  - The form names itself in the address it posts to (`/api/contact?form=fantasy`), checked against a fixed list, because the rate limit answers before the body is read. Every answer to a plain post, the rate limit's and the honeypot's quiet success included, goes to that form's result page; the function never redirects to an address taken from the request.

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
- **Performance budgets** (mobile, Lighthouse lab): Performance, Accessibility, Best Practices and SEO all ≥ 95 on `/`, `/cv` and `/fantasy` (SEO on `/fantasy` without the crawlability audit, see SEO below); LCP ≤ 1.5 s; CLS ≤ 0.05. `/` and `/cv` ship no framework JavaScript beyond the optional contact-form enhancement. On `/fantasy`, the island's own code stays at or under 30 KB gzipped, **excluding** the React runtime, and total JavaScript on the page stays at or under about 100 KB gzipped. The island, the Guild invite panel's scripts and a home page's larger ones (the contact form's, and the covers' with the haze's warm-up) wait for the first paint before they load, at most 3 s, and not at all in a browser that reports no paints (ADR 3). React stays: fantasy mode is where React shows (call made during review, §14).
- **Fonts**: self-hosted, subset, `font-display: swap`, the hero face preloaded.
- **Images**: the portrait goes through Astro's image pipeline (AVIF or WebP, explicit sizes). The committed file is a square crop of his photo, at most 1024 px, with its file details stripped, its green background toned down to sit on the dark base. The covers' artwork (Slotly, the Professor) goes through the same pipeline and loads lazily; the committed files carry no file details. The sheet's icons go through it at one, two and three times their frame: the doll's and the buff's load at once at a low priority, the mounts tab's lazily (ADR 3).
- **Motion**: animations run only under `prefers-reduced-motion: no-preference`; reduced motion also cuts the short transitions, a button's press and a cover's shadow, to nothing. A cover waits on its first frame, plays on hover or keyboard focus, never by itself, and runs back when the mouse or the keyboard leaves, so it never jumps. Where none can play (a phone or a tablet, reduced motion, no JavaScript) it is the finished picture. What starts by itself ends within 5 s and never loops (WCAG 2.2.2).
- **SEO and sharing**: page titles and descriptions, Open Graph images (one for `/`, and one for `/fantasy` that shows the character sheet, since that's the page people share), Person structured data (JSON-LD), sitemap. `/fantasy`, its tab routes and its result pages carry `noindex` and stay out of the sitemap, so a search for his name never lands on fantasy mode first (§2); people reach them by link, with their Open Graph image. Their Lighthouse SEO budget leaves out the crawlability audit, which `noindex` fails by design, so `/fantasy` gets a Lighthouse run of its own with that audit off.
- **Analytics**: cookieless only, so no consent banner is needed. Vercel Web Analytics is the default candidate if its Hobby tier covers it; the builder confirms that.
- **Quality**: typecheck, unit tests for the data schema and for the milestones the raids' bosses name, end-to-end tests for the contact form and fantasy keyboard navigation, automated accessibility checks (axe), and a Lighthouse CI run with the budgets above.

## 11. Phases

**Phase 1: ship fast (he's available now).** `/`, `/cv` plus the PDF, contact form, SEO and sharing, deployed. The Formal | Fantasy switch is hidden. Skill tags keep their depth-colored edges, listed by depth.

Phase 1 go-live requires all of these:
- The domain is bought and connected.
- The §10 quality checks pass in CI.
- The headline is confirmed. (Done on 2026-12-16, with the project facts and the case-study copy.)
- If the portrait photo isn't ready, the gold ring shows a monogram ("OU") instead, never a placeholder label.

(Calls made during review, §14.)

**Phase 2: fantasy mode.** `/fantasy` with all tabs, its icons (game-icons.net's, with their credits, at the release; painted ones since 2026-12-24, §7.5), the phone and keyboard behavior from §7.6, the fantasy contact form (§8) and its own Open Graph image. Then the switch appears on `/`, with its golden-haze transition (§7.1).

**Later.** Real item photos in tooltips, character art, and maybe more languages. The painted icons came on 2026-12-24 (§7.5).

## 12. Content Oleksandr still provides

- A portrait photo. (Done on 2026-12-19, in the hero's ring.)
- Real gear: given on 2026-12-19 (§7.2, §7.4), the DeathAdder's model (V3 Pro) included. Claude's fills in §7.2, the mount names in §7.4 and fantasy mode's Attributes with numbers (§7.1; gone since 2026-12-25) were approved the same day. He doesn't use the keyboard's wrist rest, so the Wrist item stays abstract and names no model (2026-12-19).
- The portrait's rights: settled on 2026-12-22. Oleksandr confirmed the photo is his to show altered (the hero's crop and toning, the fantasy cutout), and the site credits no photographer.
- A photo of Orpheus: settled on 2026-12-24, when he sent one. His entry had used a cat icon until then (§7.4).
- Keep the original portrait file to hand for the cutout. It never goes in the repo.
- Buy `oleksandr-usenko.com` (done) and add Vercel's DNS records. The contact form needs no mail records (§8).
- Later Apunterra milestones, whenever he wants to add them.

## 13. Left to the builder

- Project layout, component breakdown, and schema format (content collection or TS module).
- Where PDF generation runs, within the §6 requirements.
- Rate-limiting mechanism and honeypot details.
- Exact responsive breakpoints and the tooltip implementation (popover vs dialog), within §7.6.
- What each slot's icon shows (§7.5).
- The cutout tool, as long as it runs locally (§7.5).
- Stat, attribute, flavor, achievement and mount copy, within §7.3's rules. Oleksandr reviews it on the built page.
- Case-study copy, drafted from the CV. Oleksandr accepted it on 2026-12-16.

## 14. Calls made during review (Claude's; the phase 2 design calls approved by Oleksandr on 2026-12-19, the planning and building calls accepted with his go-ahead for the release on 2026-12-23, the last few made after it)

- The mockups are direction, not pixel specs. No separate design phase; Oleksandr reviews the built pages.
- The PDF is A4, at most two pages, with the same bullets as the site.
- The fantasy JavaScript budget excludes the React runtime: 30 KB gzipped for the island's code, about 100 KB gzipped in total.
- Phase 1 goes live only when the domain is connected, the quality checks pass and the headline is confirmed. A monogram stands in for a missing photo.
- Claude's phase 2 content, approved by Oleksandr on 2026-12-19: in §7.2 the Neck item, the mouse in Hands, the belt in Waist, the MX Vertical as the work mouse, the wrist rest, the name "Soulbound Band", the glasses as a trinket, every rarity and the fact behind each item's Equip line, which the stats replaced on 2026-12-24 (§7.3); the three mount names and the raids' boss lists in §7.4; the transmog label in §7.5.
- Item level is the start year of the role an item's first fact comes from, a work product counting as its employer's role; items without a dated fact show none (§7.3). Until 2026-12-25 (below).
- Fantasy mode's Attributes keep a few real numbers as stats. He approved it on 2026-12-19. Fantasy copy also restates numbers in achievements, so in phase 2 `content.md`'s no-strip rule is scoped to `/` and `/cv` (§4). Until 2026-12-25 (below).
- Every number in fantasy copy must appear in the `cv.ts` entry it cites, checked by a unit test (§7.3). Until 2026-12-25 (below).
- The character model is his photo, cut out locally from head to mid-thigh (§7.5).
- `/fantasy`, its tabs and its result pages are `noindex` and left out of the sitemap (§10).
- The fantasy form's wording: in-character headings, plain labels and errors, **Send invite**, "Invite sent. I'll reply within a day or two.", and its own result pages (§8).
- The golden haze plays only on a mode switch; fantasy tabs get at most a quick crossfade (§7.1).
- Raid bosses are `cv.ts` milestones worded from existing facts; Acteamo is one raid with three bosses (§7.4).
- A work product's item level is its employer's role start year (§7.3). Until 2026-12-25 (below).
- The design docs (`docs/superpowers/`, `docs/design/`, `docs/adr/`) go into the public repo. His CV highlights spec-driven development, and a public spec is evidence of it. This was Claude's call, and Oleksandr kept it before the first push (launch runbook §1).

Calls made while planning and building phase 2 (from 2026-12-19), accepted by Oleksandr with his go-ahead for the release on 2026-12-23:

- The "Guild invite" panel stays visible at the foot of every tab, and the call to action scrolls to it and briefly highlights it, rather than opening a panel hidden behind a button, so contact is never hidden (§7.1, §8).
- The switch shows only on the home pages and the fantasy pages, so every press of it plays the haze; `/cv`, the 404 page and the main site's contact result pages don't carry it (§7.1).
- Flavor lines are gold, upright and in quotation marks, because the fonts have no italic face (§7.3).
- The "interview transmog" label stands under the cutout, never under a drawn stand-in (§7.5).
- Each companion pet is shown in a portrait, the mascots in their own projects' art (§7.4).
- Tooltips need JavaScript, so every item's facts are also in a closed "Every item, as a list" under the sheet: a visitor without JavaScript, or whose island fails to load, still reads them all (§7.6).
- A tooltip is a disclosure: from 900 px wide a pinned one is a card placed by CSS next to its slot, over the sheet's middle, and below that a panel from the bottom of the screen (§13). Hover opens it only with a mouse on a screen at least 900 px wide, and shows it beside the cursor (the calls of 2026-12-25, below); a click, a key or a tap pins it at any width, and it closes when focus leaves its item (§7.6). What it does in a short window is under the calls made after the release, below.
- From 900 px wide the Mounts tab takes the paper doll's layout: mounts in a left column, pets in a right one, an emblem between them (a horse's head at the release, a horseshoe since the painted icons, below), and pinned tooltips that open into the middle and stay inside the sheet, short windows aside (below; §7.4; ruled while building).
- A role's bullet is cited by a phrase only it contains, and a project by its id, since bullets have no IDs of their own (§4). Until 2026-12-25, when the last citation went (below); a boss still names its milestone by its project's id and its own.
- The numbers check reads digits, and number words from "two" up ("one" is ordinary prose); each must appear in the cited CV entry written the same way ("eight" is not "8"). Flavor lines, makes and models, mount specs and the buff are exempt (§7.3). Until 2026-12-25 (below).
- Each availability status has its own guild tag, so a change of status stays one field in the CV data (§7.1).
- In the JavaScript budget, "the React runtime" is every file the island's renderer loads. The rest of the page's JavaScript, inline scripts included, counts toward the 30 KB (30 720 bytes), and "about 100 KB" is 102 400 bytes for all of it (§10).
- The sheet's React loads after the page's first paint, then at an idle moment, so its scripts don't compete with that paint. It waits at most 3 s, and not at all in a browser that reports no paints (§10, ADR 3; ruled while building).
- Lighthouse runs on `/fantasy` and `/fantasy/mounts`, the two tabs that load React, not on every tab (§10).
- Icons were vendored unmodified from a pinned commit of game-icons.net and recolored at build, with their credits in every fantasy page's footer. Replaced on 2026-12-24 by painted icons, which need no credit (below; §7.5).
- The character sheet's social image stays under 300 000 bytes, since messengers are reported to drop larger previews; until 2026-12-24 it also carried the credit for the icons it showed (§7.5, §10; ruled while building).
- A mount or a pet has no rarity; where an item names its slot, it says "Mount" or "Companion pet" (§7.4).
- On the Reputation tab, Exalted, Revered and Honored fill 8, 7 and 6 of a bar's 8 steps, with the real level in words beside each (§7.4). Until 2026-12-25 (below); the bar still has 8 steps, one per rank.
- Raids are listed in the CV's project order (§7.4).
- A milestone's label never repeats Apunterra's status line, which changes on its own: the mobile app's label is "React Native mobile app", not "on the App Store" (§7.4).
- The pets' portraits are 128 px squares, served at 1x and 2x, each under 16 000 bytes with no metadata. Each sits on its slot, not in the tooltip (§7.4). Orpheus had a cat icon in the same ring until his photo arrived on 2026-12-24.
- The mode switch is one shared, unstyled component. Each theme styles it at the same position and size (the main site's half arrives with the switch on `/`), so it holds still through the haze; the current mode carries `aria-current="true"` (§7.1).
- Since 2026-12-25 the switch's place, its size and the measures of the frame around it come from one stylesheet that both themes import, so the two can't drift apart; a theme adds only colors. The frame is as wide as the sheet on both pages, so in a wide window the home page's is wider than its content, and its left padding keeps the section links on the content's edge. The switch is still placed against the page, not inside the frame, and every word in the bar has the same size, so all of them stand on the frame's middle (§3, §7.1).
- Nothing on the page explains the rarity colors: each item says its rarity in words (§7.3). Until 2026-12-27 a legend under "Equipment" did; Oleksandr found it excessive.
- The "Guild invite" form isn't a React island: the home form's script sends it, so that behavior and its tests exist once (§8).
- A post whose address names a form that isn't on the list is treated as the main site's form, not refused, so a plain post lands on the main site's result pages (§8).
- An email from the fantasy form carries one extra line, "Form: Fantasy sheet"; its subject reads like the home form's (§8).
- The one call to action shows unless the availability status is `not-looking`, when the guild tag says "Not Recruiting" and a button asking for an invite would contradict it; the panel stays. The CV data's `openTo` no longer decides it: until 2026-12-25 there was a call for each kind of work that list names (§7.1).
- `/fantasy/sent` and `/fantasy/error` have the tab bar, with its switch, and the footer, but neither the character header nor the panel, although §8 puts the form on every fantasy page: a page that reports a sent or failed message doesn't offer the form again, and the error page links back to it (§8).
- The "Guild invite" form's field errors take the main site's error color, `#FFA39A`: 7.7:1 on the panel, 8.6:1 on the base (§7.1).
- The "Guild invite" panel's scripts wait for the first paint, as the sheet's React does; until then the call to action is a plain link and the form a plain post (§10, ADR 3; ruled while building).
- Back and Forward between the modes play the haze of the direction travelled when the browser reports where the visitor came from. A browser that doesn't leaves only the referrer, which is trusted only on a page's first reveal after a fresh navigation, so Back and Forward play nothing there (§7.1).
- The way back to formal blurs by 12 px with a touch of sepia, the gold glow on the way into fantasy is centered a little above the middle of the screen, and the crossfade between tabs takes 150 ms (§7.1).
- The haze plays only between a home page and a fantasy page, whatever the home page's language (translations spec §4). Nothing plays between two home pages, on the character sheet's link to a CV page (ruled while building), or on the "Guild invite" result pages when a visitor reaches them from the form or goes back to the sheet (§7.1).
- During the haze the switch crossfades to its new colors in the browser's own 250 ms, ahead of the page, so the press is answered at once (§7.1; ruled while building).
- On the home page everything in the frame is on one line from 816 px, the language codes, the CV link and the switch at its right end, on the same dark fill. Below 816 px (640 px until the codes came, 600 px until the frame did) those share the first line and the section links spread over the second; what the codes do on a narrow phone is in the translations spec, §3. A keyboard still reaches the section links first, as on a wide screen, so below 816 px the focus order differs from the order on screen (§3; ruled while building).
- Below 900 px the sheet's switch has the first line of the frame, across from a gold diamond and a fading rule, the character header's own, and the tabs wrap under it. With the text doubled in a narrow window, the frame gives up most of its inset and the switch stands alone on its line, on both pages. `/cv`, the 404 page and the main site's contact result pages keep the plain header, without a frame (§3, §7.1).
- The main site's styles for the switch are in a stylesheet of their own, which only the home page loads. Added to the stylesheet the main site's pages share, they made that one too large for Astro to write into the page, so it became one more file to download before the first paint: about 150 ms more on the home page in the slow case of ADR 3, which took it over the LCP budget (§10, ADR 3; ruled while building).
- Until 2026-12-24 the main site's footer linked to the icon credits on the character sheet instead of repeating them. From the home page that link was a change of mode and played the haze; from the 404 and contact result pages, which carried it too, nothing played. The link went with the credits (below; §5, §7.5).
- The character model's photo loads at once, before the first paint, but at a low priority. Without that hint it took `/fantasy` over its LCP budget in the slow case of ADR 3 (about 1 655 ms); with it the page stays at about 1 430 ms. On the deployed site, in Chromium on slow lines, the hint makes the photo appear at most 14 ms later at the median, so it stays (§7.5, §10, ADR 3; ruled while building, measured on 2026-12-23).
- The committed cutout is a truecolor PNG with alpha, at most 1 004 px tall and under 800 000 bytes, not a palette PNG, which looked grainy on skin; visitors only get the small WebPs made from it (§7.5; ruled while building).
- Beside a contact form, the column with the email address is never narrower than the address, so on a tablet the form gives way and the address stays on one line (§7.1, §8; ruled while building).
- The golden haze's styles reach the home page in the stylesheet it links, and a fantasy page in its HTML. In the home page's HTML too, beside the portfolio's covers, they took that document 88 bytes past what Lighthouse's model delivers in a first response: one more round trip in the slow case of ADR 3 (§7.1, §10, ADR 3; ruled while building).
- The display font is a copy in the repository, without the glyph names and the numeric features nothing set in it uses (fractions, tabular and lining figures), so that the home page stays inside its LCP budget when Lighthouse takes its larger graph. Nothing looks different (§5, §10, ADR 3; ruled while building).
- On the Reputation tab the panel fills the column, and its rows (languages until 2026-12-25, factions since) stand two abreast from 48 rem, so no bar grows into a long line (§7.4; ruled while building).
- Beside the taller Attributes panel, Raid progress spreads its raids over the panel's height instead of leaving an empty foot, and the two panels' first rows start at the same height (§7.1; ruled while building).
- A bar of ranks ends its fill 1 px short, at its last rank mark, so no sliver of gold shows past it (§7.4; ruled while building).
- A raid's link to its product's site shows the site's hostname (§7.4; ruled while building).
- The hold on the haze gives up after 600 ms, and the warm-up's sample is drawn for two frames. The sample has to follow the sheet's look: a new kind of drawing there joins the sample, or a first play stalls again (§7.1; ruled while building).
- A second play in the same tab waits for the sheet's frame too, about four frames: skipping that would need the browser's storage, which the site didn't use then, and uses now only for the way back from the sheet (translations spec §4) (§7.1; ruled while building).
- The inline script that decides what plays has two size caps of the project's own: under 2 000 bytes on the home page, whose HTML has to fit a first response and where nothing is held, and under 2 500 on a fantasy page, whose copy carries the hold. The JavaScript budgets are §10's and stay as they were (§7.1, §10; ruled while building).

Calls made after the release, while building the two fixes Oleksandr asked for (2026-12-24):

- A pinned tooltip's card that the window would cut moves, on the Mounts tab too, where it may then leave the sheet (§7.4, §7.6): a side slot's slides up or down beside its slot, a weapon's opens downward when it is cut above and has more room below, and one still cut scrolls into view. Until 2026-12-25 a hovered card stood beside its slot too, and two could be left cut (below).
- With the browser's text set to twice its size, every page still fits a window 320 px wide, without a sideways scroll. There the paper doll takes one column, a mount's words go under its picture, an achievement's medal sits above its title, the home page's CV link takes a line of its own, and headings and names shrink until their longest word fits; only a long word in running text, or the email address, may break. Nothing changes at the usual text size (§5, §6, §7.6).

Calls made with the painted icons (2026-12-24):

- Oleksandr picked the painted style from samples, "for now". So an icon is one file that a new picture replaces, and the page only frames it (§7.5).
- All the icons changed, not only the signature items §7.5 first named for later, so no credited work is left: the credits list in the fantasy footer, the credit line on the social image and the main site's footer link to them are gone (§5, §7.5). From the home page the switch is the only way into fantasy mode again.
- Each mount's picture shows the machine itself: his PC's real case, with its glass side and the orange light down its front, the MacBook in its space black, and the console with a controller in front of it, since a console alone is a plain slab at 60 px. The MacBook's mount was the Silver Notebook until Oleksandr corrected its color; it is the Obsidian Notebook now (§7.4).
- Orpheus has a portrait from Oleksandr's photo, made as the other pets' are: only cropped, resized and a little brighter, with the wall behind him continued a few pixels past the photo's edge so both ears fit the ring. So a pet always has a portrait and only a mount an icon. The Mounts tab's emblem is a horseshoe (§7.4).
- A slot's own gradient and inner shadow lie under the picture and show only until it has loaded; its border, ring and glow are unchanged (§7.1).
- A gear icon's backdrop is painted in its rarity's color. A unit test pins each icon to its rarity; nothing checks the pixels (§7.5).
- The icons are image files at one, two and three times their frame, no longer shapes in the page's HTML. The doll's and the buff's load at once at a low priority; the mounts tab's and the emblem load lazily (§10, ADR 3). The character sheet's HTML halved, from 25 565 to about 13 100 bytes compressed, and its largest paint came no later: about 1 430 ms in ADR 3's forced case. The golden haze still played whole on every first and second play (`pnpm haze:first-play`).
- The character sheet's HTML has to fit a first response now, as the home page's and the Mounts tab's do: padded past it, the page went to about 1 505 ms, over the budget. `pnpm check:build` holds it to the same 14 200 bytes (§10, ADR 3).

Calls made with the stats (2026-12-24):

- Oleksandr's own: stats with points instead of sentences, a few main and secondary ones that the items share, the rarer the item the better he knows what it adds to, the names Engineering and Multitasking, and the wedding ring's bonus and passive. He saw the points of every other item before they were built (§7.2, §7.3).
- Claude's: the totals in the Attributes panel, the ring's bonus counted in each, and the heading "From the CV" over the real numbers (§7.1); which entry each stat cites (§7.2), and so the item levels, which moved on five items: Head and Hands to 2018, Back to 2018 and Wrist to 2025 from none, and Legs to none. The totals stay; the heading, the citations and the years went on 2026-12-25 (below).
- The header's class line keeps "Frontend Engineer", which is his headline today (§7.1). Until 2026-12-25 (below).

Calls made with the full paper doll (2026-12-24):

- Oleksandr's own: a solid background behind the character, more items so that both sides have as many, and an effect on use for the duck and maybe the other trinket.
- Claude's: which slots, the Shirt and the Tabard, as the genre has them on that side; their names, pictures, rarities, points and (until 2026-12-25) facts (§7.2); both trinkets' effects, which are text only (§7.3); and the soft light that stays behind the character (§7.5).
- The tabard's name and flavor say nothing about whether he is looking for work, so they hold for every availability status while the guild tag follows it (a unit test).
- The character sheet's social image shows the gear as the sheet does: eight items down each side, and the weapons at the foot, on either side of the site's host (§10).

Calls made with the version for fun (2026-12-25):

- Oleksandr's own: the sheet is for fun, doesn't have to match him, isn't aimed at recruiters, and loses its awkward moments, the numbers from the CV first. A first draft that kept his real numbers and roles inside the jokes was turned down for that reason.
- Claude's, which Oleksandr accepted with his go-ahead for the release: every line of the new copy, which is the class line, the statistics, the achievements, the factions with their notes and the tabs' intros (§7.1, §7.4); the item levels (§7.3); the machines' short lines (§7.4). Three of the statistics are plainer than the first ones, which he didn't get: a visitor shouldn't need a joke explained (§7.1).
- The stats' names and points, the gear's names and jokes, the raids, the guild tags and the Guild invite stay as they were. The raids are the one part still read from the CV data, since they are the real projects with links to them; a boss whose milestone is gone fails the build (§4).
- The eight standings, Hated to Exalted, are the names and the order of World of Warcraft's own reputation ranks. Each is an ordinary English word, and three were on the page before; the other five came with the factions. Oleksandr kept the whole ladder, knowing whose it is (§7.4).
- A faction's standing and note have a line of their own under its name at every width: beside it, some rows would have fitted on one line and others not (§7.4).
- In a narrow window with the browser's text doubled, an achievement's title and a faction's name shrink until their longest words, "Archaeologist" and "TypeScript", stay whole. Nothing changes at the usual text size (§7.6).
- Oleksandr's own, later that day: the tower mount's flavor line names a real person, Sam Altman, in a joke about its 128 GB of memory (§7.3, §7.4).

Calls made with the tooltip that follows the cursor (2026-12-25):

- Oleksandr's own: a hovered item's tooltip opens near the cursor and follows it.
- Claude's: the card stands 20 px from the cursor's point, to its right and below it, or on its left or above it where the window ends, and it is whole in any window at least 8 px taller than itself. It lies over everything and takes no pointer events, so what it covers still works. It has no entrance, since it moves with the hand, and under reduced motion it still follows. A click pins it beside its slot, as before (§7.6).
- Claude's finding: WCAG 1.4.13 (content on hover or focus) isn't met by a hovered card. The criterion asks that the pointer can be moved onto the content, and a card that moves with the pointer is never reached. Its other two conditions are met: Escape closes the card without a move of the pointer, and the card stays while the pointer is over the slot. What is lost is resting the pointer on the card, selecting its text and, with a screen magnifier, bringing its far side into view by moving the pointer there. A click pins the same card beside its slot, where the pointer can go onto it, the keyboard always opens the pinned one, and the closed list under the sheet has every item. These give the content another way; they don't make the criterion pass, and axe doesn't test it.
- Oleksandr was told on 2026-12-25 that the mouse can't be moved onto a card that follows it and that a click pins it for anyone who needs that, and then approved releasing the change.
- The invisible bridge between a slot and its card, which let the pointer cross onto a hovered card, is gone with it.

**React first (2026-12-28).** The CV leads with React, the stack of his current work. Oleksandr approved these on 2026-12-28:
- Apunterra is the first entry of Experience: "Sole owner and developer, own product", from August 2025, when the work on its app began. It overlaps two jobs, so the title itself says that it is a product of his own. That it began as a side project is said by its first bullet on the CV, and by its tile on the home page.
- The stack line, which the CV's title line ends in, is "React, React Native, TypeScript". Vue 3 stays a core skill, and the headline and the pages' descriptions stay as they were.
- The summary opens with React, and its ten years are of frontend work: no sentence counts them beside a list of frameworks, which would read as ten years of each.
- React Native is a strong skill, since its app is in a store. TanStack Query, React Router and React Hook Form, which Apunterra's portal uses, and Playwright, which this site's tests use, joined the skills lists.
- A long role may break between two bullets in the PDF (Claude's call): kept whole, Datacave AG's left the foot of the first page empty and the CV needed a third.

## 15. Before the first public push

Done on 2026-12-17, before `main` was first pushed (launch runbook §1).

- Remove the local file path to the source CV from §4 and from the phase 1 plan, and from git history: the commits that first added them held it.
- Check that no file in the repo or its history contains the phone number. That includes the source CV PDF, which must never be committed.
- Re-read the docs for anything that shouldn't be public: placeholders, unconfirmed claims, private notes.
- Re-read `CLAUDE.md` and `.claude/rules/` the same way: they are public too.
- Make sure the repo is under his personal GitHub account (§10).

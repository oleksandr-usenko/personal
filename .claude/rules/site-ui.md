---
paths:
  - "src/components/**"
  - "src/assets/**"
  - "tests/unit/portrait.test.ts"
  - "src/styles/site.css"
  - "src/styles/base.css"
  - "src/scripts/**"
  - "src/pages/index.astro"
  - "tests/e2e/home-*.spec.ts"
  - "src/pages/404.astro"
  - "tests/e2e/not-found.spec.ts"
  - "tests/unit/contrast.test.ts"
  - "public/favicon.svg"
  - "tests/unit/cover-art.test.ts"
---

# The main site's look, sections and accessibility

- The look is direction C, "armor off" (site spec §5). Colors are the tokens in `site.css`'s `:root`: base, glow, surface, text, soft text, muted, heading, gold and its hover, line, the portrait's ring fill, error, the "available" green and the three skill-tier edges. Use a token; a new color becomes a token there first. The one exception is a cover's drawing: its colors, and the shadow under a cover, are written in `covers/` and `PortfolioSection.astro`, because they belong to the picture, not to the theme. Dark only. Cormorant Garamond sets the name and headings, Karla the body; they come through Astro's Fonts API, never a stylesheet link. The layout preloads every face the first screen is set in (Cormorant Garamond 600, Karla 400 and 600): a face that arrives after the first paint swaps in and moves the hero's buttons, a layout shift (`home-hero.spec.ts`).
- The line token borders fields and the secondary button, so it keeps 3:1 against base and surface (WCAG 1.4.11, `contrast.test.ts`). Text tokens keep 4.5:1.
- A page imports its theme's CSS itself (`index.astro` imports `site.css`). The layout imports only `base.css`, the rules both themes share (box sizing, the skip link's position, visually hidden text), so `/cv` never ships the main site's styles and the main site never ships the CV's.
- The sections, in order: hero, portfolio, experience, skills, contact (site spec §5). Each is a component in `src/components/site/` rendering a `section` with an id; the header links to them as `/#id`, so the links work from every page.
- The portfolio, `cv.projects` in the data, is big tiles without a box, two to a row and one on a phone: a 16:10 cover, then on the page itself the name, the role, a link to the product, what the product is, the stack. Only a side project's tile adds its status and what I built. A work project's story is Experience's to tell, never both (`home-sections.spec.ts`).
- The home page is the condensed view: experience shows each role's first four bullets (`HOME_BULLETS` in `ExperienceSection.astro`) and links to `/cv`, which shows them all. The numbers of a work project's `outcome` have to be among those bullets.
- A tile's link reaches over its cover, not over its text. Focused, it rings both.
- A cover is a drawn scene, one component per project in `src/components/site/covers/`, picked by project id in `PortfolioSection.astro`; the build fails for a project without one. It is `aria-hidden`: the tile's text says what the product is. It is sized in `cqw`, so it scales with the cover. Its artwork in `src/assets/covers/` (Slotly, Professor Whiskerstein) belongs to Oleksandr's own products, goes through `<Image>`, loads lazily and carries no file details (`cover-art.test.ts`). Twind's and Acteamo's covers are original drawings with invented names: no logo, screenshot or client data of an employer.
- A cover waits on its first frame, so nothing jumps when it sets off (Oleksandr's choice, 2026-12-22). It plays when the mouse stays on it for 120 ms or the keyboard reaches the tile's link, holds its last frame while they stay, and runs back three times as fast when they leave, from wherever it is; never by itself, and never on a touch, since a tap opens the link. Its CSS is the finished picture; the animations are `both paused` inside `(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (scripting: enabled)` (some phones claim to hover, none has a fine pointer), and `covers.ts` runs them. So a phone, reduced motion and a browser without JavaScript show the finished picture. A new moving part goes into `home-covers.spec.ts`'s list.
- Two things move without being asked, in CSS alone and never under reduced motion: the portrait's ring draws itself once on load, and Experience's career line fills as the reader scrolls. What starts by itself ends within 5 s and never loops (WCAG 2.2.2, `home-motion.spec.ts`). An `animation-timeline` goes with longhands (`animation-name` and the rest), never the `animation` shorthand: the build folds the two into one that browsers reject, and only `pnpm check:build` sees it, since the end-to-end tests run on the dev server. Astro scopes neither keyframes nor `@property`: name each after its component (`ap-pop`, `--portrait-ring`).
- Color never carries meaning alone (WCAG 1.4.1). The skill tags' edge colors are the one exception, Oleksandr's choice: they have no legend, so nothing visible names a tag's tier. The tags run from core to working, which only hints at it, and each names its tier in visually hidden text (`home-hero.spec.ts`).
- A link to another site goes through `ExternalLink.astro`: it opens in a new tab, with `rel="noopener noreferrer"`, and ends in a visually hidden "(opens in a new tab)" (`home-sections.spec.ts`).
- The email address shows through `ObfuscatedEmail.astro`: the HTML holds "user [at] domain" and two data attributes, and `email-link.ts` turns it into a mailto link in the browser. Never write the address into markup.
- The hero's portrait is `src/assets/portrait.jpg`, the only file `Portrait.astro` takes: a square crop of 340 to 1024 px, its greens toned down to sit on the dark base, whose only metadata block is the plain JFIF header (no EXIF, XMP, IPTC, color profile or comment, which carry the photographer, camera and dates). Never the original photo, which the public repo would publish (`portrait.test.ts`). The monogram is only a fallback: without the file, `home-hero.spec.ts` fails.
- An unknown address gets `404.astro`: the header and footer, a line saying what happened, and links home, to the CV and to the contact form. Vercel serves it as a static file with status 404. The favicon is `favicon.svg`, the gold monogram on the base color.
- Nothing mentions the fantasy mode, its toggle or its address until phase 2 ships it (site spec §11).
- Every page works at 320 px wide without horizontal scrolling, has one `h1` and headings that never skip a level, keeps a visible focus outline (the gold one in `site.css`), and turns transitions off under `prefers-reduced-motion`.
- Copy is plain and in sentence case, in the words a recruiter uses. The strings the spec fixes ("Write to me", "Download CV (PDF)", "Send message", the contact form's messages) are quoted from it, never reworded.
- As in JSX, a line break between two inline elements renders no space (Astro's `compressHTML` default): write `{' '}` where a space must stay.

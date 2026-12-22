---
paths:
  - "src/components/site/**"
  - "src/components/*.astro"
  - "src/assets/portrait.jpg"
  - "tests/unit/portrait.test.ts"
  - "src/styles/site.css"
  - "src/styles/site-switch.css"
  - "src/styles/base.css"
  - "src/scripts/{contact-form,email-link}.ts"
  - "src/pages/index.astro"
  - "tests/e2e/home-*.spec.ts"
  - "src/pages/404.astro"
  - "tests/e2e/not-found.spec.ts"
  - "tests/unit/contrast.test.ts"
  - "public/favicon.svg"
---

# The main site's look, sections and accessibility

- The look is direction C, "armor off" (site spec §5). Colors are the tokens in `site.css`'s `:root`: base, glow, surface, text, soft text, muted, heading, gold and its hover, line, the portrait's ring fill, error, the "available" green and the three skill-tier edges. Use a token; a new color becomes a token there first. Dark only. Cormorant Garamond sets the name and headings, Karla the body; they come through Astro's Fonts API, never a stylesheet link. The layout preloads every face the first screen is set in (Cormorant Garamond 600, Karla 400 and 600): a face that arrives after the first paint swaps in and moves the hero's buttons, a layout shift (`home-hero.spec.ts`).
- The line token borders fields and the secondary button, so it keeps 3:1 against base and surface (WCAG 1.4.11, `contrast.test.ts`). Text tokens keep 4.5:1.
- A page imports its theme's CSS itself (`index.astro` imports `site.css`). The layout imports only `base.css`, the rules both themes share (box sizing, the skip link's position, visually hidden text, and the contact form's honeypot, which both themes' forms need), so `/cv` never ships the main site's styles and the main site never ships the CV's.
- The sections, in order: hero, projects, experience, skills, contact (site spec §5). Each is a component in `src/components/site/` rendering a `section` with an id; the header links to them as `/#id`, so the links work from every page.
- Projects are case studies (the product, what I built, the outcome, the stack, a link to the product), never a gallery of cards. The home page is the condensed view: experience shows each role's first three bullets (`HOME_BULLETS` in `ExperienceSection.astro`) and links to `/cv`, which shows them all.
- Color never carries meaning alone (WCAG 1.4.1): a skill tag's edge color has a legend in words, and each tag carries its tier as visually hidden text.
- A link to another site goes through `ExternalLink.astro`: it opens in a new tab, with `rel="noopener noreferrer"`, and ends in a visually hidden "(opens in a new tab)" (`home-sections.spec.ts`).
- The email address shows through `ObfuscatedEmail.astro`: the HTML holds "user [at] domain" and two data attributes, and `email-link.ts` turns it into a mailto link in the browser. Never write the address into markup.
- The hero's portrait is `src/assets/portrait.jpg`, the only file `Portrait.astro` takes: a square crop of 340 to 1024 px, its greens toned down to sit on the dark base, whose only metadata block is the plain JFIF header (no EXIF, XMP, IPTC, color profile or comment, which carry the photographer, camera and dates). Never the original photo, which the public repo would publish (`portrait.test.ts`). The monogram is only a fallback: without the file, `home-hero.spec.ts` fails.
- An unknown address gets `404.astro`: the header and footer, a line saying what happened, and links home, to the CV and to the contact form. Vercel serves it as a static file with status 404. The favicon is `favicon.svg`, the gold monogram on the base color.
- The home page's header carries the Formal | Fantasy switch, a plain link that works without JavaScript. The header shows it only when the page asks (`modeSwitch`), and only the home page does, because only the home page opts in to the view transition, so every press of it plays the haze. The CV page, the 404 page and the contact result pages have none.
- `site-switch.css`, which only `index.astro` imports, gives `.mode-switch` the position and size fantasy mode's stylesheet gives it, so it holds still between the modes, and gives the header room for it. Its selectors outweigh the `site.css` rules they change: in the build the two arrive in the other order. In forced colors, where the browser drops the fill, the current mode takes the system's `Highlight` pair instead of a token.
- `site.css` stays under 4 096 bytes in the build, which `pnpm check:build` enforces through its limits on linked stylesheets: Astro writes a stylesheet into the page only up to there. Past it, it becomes a file that every page of the main site loads before its first paint, which took `/` to 1 504 ms in ADR 3's forced case, over the budget. Styles that only one page needs go into that page's own file.
- The footer links to the icon credits on the character sheet.
- Every page works at 320 px wide without horizontal scrolling, has one `h1` and headings that never skip a level, keeps a visible focus outline (the gold one in `site.css`), and turns transitions off under `prefers-reduced-motion`.
- Copy is plain and in sentence case, in the words a recruiter uses. The strings the spec fixes ("Write to me", "Download CV (PDF)", "Send message", the contact form's messages) are quoted from it, never reworded.
- As in JSX, a line break between two inline elements renders no space (Astro's `compressHTML` default): write `{' '}` where a space must stay.

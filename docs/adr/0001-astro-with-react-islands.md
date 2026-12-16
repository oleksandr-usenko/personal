# 1. Astro, with React islands for fantasy mode

Date: 2026-12-16. Status: accepted.

## Context

This site has one job: get recruiters and hiring managers to contact me. It also serves as a work sample. My CV claims Core Web Vitals, bundle-size and accessibility work, so the site has to meet those claims when someone opens devtools or this repo.

The site has three views of one set of CV facts:
- the main site
- a one-page CV that prints to the downloadable PDF
- later, a "fantasy mode" character sheet with tooltips, tabs, touch and keyboard interaction.

Everything except fantasy mode is static content. The only server-side piece is the contact form, which sends me an email.

Options considered:

1. **Astro, with React only for the interactive parts of fantasy mode.** Every page ships as static HTML, and JavaScript is added only where interaction needs it.
2. **Next.js, as a static export.** React end to end, but more framework and more default JavaScript than a few static pages need. A static export also loses server actions, so the form would still need a separate function.
3. **Vite + React with prerendering** (for example React Router's prerender mode). Familiar tooling and full control, but routes, head tags, images and the PDF step would all be built by hand.

Vue/Nuxt was dropped because my CV leads with React and I'm targeting React roles. A plain single-page app was dropped because it would hurt the LCP and SEO the CV promises.

## Decision

Use Astro 7 with static output, and the `@astrojs/vercel` adapter for the one on-demand route, `/api/contact`.
- CV facts live in a single Zod-validated TypeScript module that every view reads.
- Phase 1 (main site, CV page, contact form) ships no framework JavaScript, only small plain scripts.
- React arrives with fantasy mode, as islands.

The build writes static files to `.vercel/output/static`, and pages are served without a trailing slash (`/cv/` redirects to `/cv`).

## Consequences

- The main site and the CV are plain HTML, which makes the performance budgets (Lighthouse ≥ 95, LCP ≤ 1.5 s, CLS ≤ 0.05) easy to keep.
- Astro isn't on my CV, and React appears only in fantasy mode. The repo shows React there, and the architecture choice is the work sample here.
- On-demand routes need the Vercel adapter, so `astro preview` isn't used. End-to-end tests run against `astro dev`, and Lighthouse runs against the static output.
- Transitive packages resolve with pnpm's `resolution-mode=time-based`: each resolves to a version published before the newest pinned direct dependency. Together with exact pins on direct dependencies at least two weeks old, this keeps very new packages out.

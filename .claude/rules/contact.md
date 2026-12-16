---
paths:
  - "src/lib/contact/**"
  - "src/pages/api/**"
  - "tests/unit/contact-*.test.ts"
  - "astro.config.ts"
  - ".env.example"
---

# The contact endpoint: validation, spam defence, Mailgun and settings

- `POST /api/contact` is the site's only server code. `src/pages/api/contact.ts` renders on demand (`prerender = false`) and only wires the settings and dependencies into `handleContact` (`handler.ts`), which holds the behavior and is tested without Astro.
- The handler goes in this order: rate limit, honeypot, validation, send (site spec §8). A request whose `Accept` asks for JSON gets `{ ok: true }` or `{ ok: false, error, fields? }` with 429, 422 or 502. A plain form post gets a 303 to `/contact/sent` or `/contact/error?reason=…`, so the form works without JavaScript.
- The honeypot field `website` is the main spam defence: a post that fills it is told it succeeded and sends nothing. The rate limiter (`rate-limit.ts`) is best-effort, because each function instance keeps its own memory; it holds at most 10 000 addresses.
- The validation messages are fixed copy (`validate.ts`). Lengths count code points (`[...s].length`), so a Cyrillic letter or an emoji counts as one character.
- Visitor text that goes into an email header has every line break replaced by a space (the subject). The visitor's address goes into Reply-To only after validation accepted it.
- The visitor sees an error code, never a detail. The function log gets the error's message, never the visitor's message or address.
- `mailgun.ts` follows Lessonberg's mailer: the EU host, Basic auth, `h:Reply-To`, `o:tracking=no`, and a 10-second timeout that also ends a fetch that ignores its abort signal.
- Settings come from `astro:env`, declared in `astro.config.ts`. `MAILGUN_API_KEY` is a secret: read at run time, never in the bundle. The others are server-only but public, so the build inlines them. A new setting goes in the schema and in `.env.example` with a dummy value, and into Vercel's environment variables before the change ships.
- `CONTACT_DRY_RUN` is true locally and in the end-to-end tests: everything runs, nothing is sent.
- `clientAddress` is a getter that throws when the runtime can't tell the address: the route reads it from the context inside a `try`, never by destructuring. Without it, the first `x-forwarded-for` entry stands in, then "unknown".

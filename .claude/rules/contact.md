---
paths:
  - "src/lib/contact/**"
  - "src/pages/api/**"
  - "tests/unit/contact-*.test.ts"
  - "astro.config.ts"
  - ".env.example"
  - "src/components/site/Contact{Section,SentPage,ErrorPage}.astro"
  - "src/components/{ContactFields,ContactScript,LateScripts}.astro"
  - "src/components/fantasy/GuildInvite.astro"
  - "src/scripts/contact-form.ts"
  - "src/pages/contact/**"
  - "src/pages/es/contact/**"
  - "src/data/words*.ts"
  - "src/pages/fantasy/{sent,error}.astro"
  - "tests/e2e/contact.spec.ts"
  - "tests/e2e/fantasy-invite.spec.ts"
  - "tests/unit/config.test.ts"
---

# The contact form and its endpoint: validation, spam defence, Mailgun and settings

- The form (`ContactSection.astro`) works without JavaScript: a plain POST, then its language's sent page (`/contact/sent`), or its error page (`/contact/error`), which renders on demand from its `reason`. `contact-form.ts` sends it in place: it posts the `FormData` asking for JSON, and disables the button ("Sending…") so a double click sends once. It marks each rejected field with `aria-invalid` and its message through `aria-describedby`, then focuses the first. A network failure, or any answer that isn't the JSON contract, shows the generic error and never what came back.
- Both forms render `ContactFields.astro`, so the fields, their ids and the honeypot exist once. It has no styles and no script: each theme styles its classes, and each form names its button (`submitLabel`). Their script, `ContactScript.astro`, belongs to the page, not the form: a home page and the Guild invite panel each hold it back until the first paint (`LateScripts.astro`, ADR 3). Until it has come, or when it never does, the form is the plain POST; `data-enhanced` on the form says that it has taken over.
- The fantasy form (`GuildInvite.astro`) renders the same fields, posts to the same function with `form=fantasy`, and its plain posts land on its own result pages, `/fantasy/sent` and `/fantasy/error`.
- Every word of the site's form lives in the words files (`words.<lang>.ts`, under `contact`): the labels, "Sending…", the titles and the reply time, the error lines and what is wrong with a field. Only the fantasy form's own two titles are in `forms.ts`, in English. `forms.ts` gives each form its address, its result pages and its lines for a language, and only server code imports it. `messages.ts` picks the error line for a `reason`, which comes from the address and may be anything: one it doesn't know gets the generic line. The email address, as a link, follows every error line.
- `contact-form.ts` is one script for both forms and every language, so it holds no words and imports nothing (`contact-script.test.ts`). The status element hands it the five lines it shows: `data-sent-message`, `data-sending`, `data-error-generic`, `data-error-rate-limited` and `data-error-send-failed`, which both forms spread from `statusWords` (`forms.ts`). What is wrong with a field it shows as the endpoint words it. A new line for the script goes there too, never into it.
- The honeypot input sits off-screen in an `aria-hidden` wrapper, with `tabindex="-1"`, `autocomplete="off"` and the common password managers' ignore attributes, and its label reads "Leave this field empty" for anyone who meets it without CSS. No person, keyboard or screen reader reaches it; nothing can promise that no autofill ever fills it, so each hit is logged.
- `POST /api/contact` is the site's only server code. `src/pages/api/contact.ts` renders on demand (`prerender = false`) and only wires the settings and dependencies into `handleContact` (`handler.ts`), which holds the behavior and is tested without Astro.
- The handler goes in this order: rate limit, honeypot, validation, send (site spec §8). A request whose `Accept` asks for JSON gets `{ ok: true }` or `{ ok: false, error, fields? }` with 429, 422 or 502, whichever form sent it. A plain form post gets a 303 to its form's sent page or to its error page with `?reason=…`, so the form works without JavaScript. A form names itself with `form` in the address it posts to (`/api/contact?form=fantasy`), read before the rate limit, which answers before the body is read, and checked against the fixed list in `forms.ts`: any other value is the site's form. A plain post is always answered on that form's own pages, the rate limit and the honeypot's quiet success included, and the function never redirects to an address from the request (site spec §8).
- The site's form names its language in the same address (`/api/contact?lang=es`; the English one names none), and `contactLocale` (`forms.ts`) looks it up in the list of languages: any other value is English, and so is the fantasy form whatever it names. The value comes from a stranger, so it only picks from the list and never goes into a redirect, a header or the email. The language found decides the result pages and the words for a rejected field.
- The email is in English whatever the form's language, the topic included (`TOPIC_LABELS`). After the topic it names the fantasy form ("Form: Fantasy sheet"), then a language other than English ("Language: Spanish"), so the reply can be in it.
- The honeypot field `website` is the main spam defence: a post that fills it is told it succeeded, sends nothing, and leaves one log line without the visitor's details. The rate limiter (`rate-limit.ts`) is best-effort, because each function instance keeps its own memory; it holds at most 10 000 addresses.
- `validate.ts` takes its messages from the caller, in the form's language. Lengths count code points (`[...s].length`), so a Cyrillic letter or an emoji counts as one character.
- Visitor text that goes into an email header has every line break, Unicode's own included, replaced by a space (the subject), and so has the name in the email's text, where it could otherwise write a "Form:" or "Language:" line of its own. The visitor's address goes into Reply-To only after validation accepted it.
- The visitor sees an error code, never a detail. The function log gets the error's message, never the visitor's message or address.
- `mailgun.ts` follows Lessonberg's mailer: the EU host, Basic auth, `h:Reply-To`, `o:tracking=no`, and a 10-second timeout that also ends a fetch that ignores its abort signal.
- Settings come from `astro:env`, declared in `astro.config.ts`. `MAILGUN_API_KEY` is a secret: read at run time, never in the bundle, and `validateSecrets` fails the build when it is missing. The others are server-only but public, so the build inlines them. A production build (`VERCEL_ENV` is production) with `CONTACT_DRY_RUN` on stops (`settings.ts`), whether the setting is exported or in a `.env` file: `buildEnv` reads the files astro:env reads for a production build, in Vite's order, though it expands no `${VAR}`. `config.test.ts` checks both. A new setting goes in the schema and in `.env.example` with a dummy value, and into Vercel's environment variables before the change ships.
- `CONTACT_DRY_RUN` is true locally and in the end-to-end tests: everything runs, nothing is sent.
- `clientAddress` is a getter that throws when the runtime can't tell the address: the route reads it from the context inside a `try`, never by destructuring. Without it, the first `x-forwarded-for` entry stands in, then "unknown".

# Launching oleksandr-usenko.com

A checklist for taking phase 1 live: the main site, `/cv` with its PDF, and the contact form. Steps marked **(you)** are Oleksandr's own: accounts, payments, DNS. Steps marked **(Claude)** are repository work Claude does once Oleksandr says go. Nothing is pushed, merged or made public without that go-ahead.

## 1. Before the first push

The GitHub repository is already public, so the first push publishes everything in it, history included. Do these in order.

- [ ] **(you) Decide what stays public** (site spec §15). Everything in the repo was written to be public, but these are yours to decide:
  - Your email address is in plain text in `src/data/cv.ts`, the tests and the phase 1 plan, and the committed PDF links to it. The site's HTML hides it from scrapers; a public repo doesn't. Keep it, or swap it for a forwarding address.
  - `CLAUDE.md`'s "Working with agents" section names the AI models and how they split the work. Keep it as evidence of the workflow, or cut it.
  - `docs/design/mockups/cv-swiss-grid.png` and `formal-directions.html` show the brainstorming tool's frame and prompt around the designs. Keep, crop or remove them.
  - Spec §14 lists the calls Claude made on your behalf, such as making these docs public. Overrule any you disagree with.
  - Then re-read `docs/`, `CLAUDE.md` and `.claude/rules/` for anything else.
- [ ] **(Claude)** Make the changes you decided, on the branch. A swapped email address also needs `pnpm build && pnpm assets`, with the new PDF committed.
- [ ] **(Claude) Merge** the `worktree-phase-1` branch into `main`, then remove the worktree.
- [ ] **(you) Decide what happens to git history.** Older commits still hold what the files no longer do:
  - the local path to the source CV PDF, in spec §4 and the phase 1 plan, removed in "docs: prepare for public repo";
  - a private detail about Lessonberg's users and two notes from the design conversation, in the spec and this runbook, removed in "fix: final review: dry-run guard reads .env, launch checklist names its checks" (`git show` on that commit lists each line);
  - whatever the first step removed.

  Pick one:
  - **Rewrite history (recommended).** The history that shows the spec-driven workflow stays. It needs `git-filter-repo` installed, and runs on `main` in the main checkout once no worktree is left:
    - Write a replacements file outside the repo, one line per removed text, as `old text==>[removed]`, then run `git filter-repo --force --replace-text <file>`.
    - A removed file, such as a mockup, also needs `git filter-repo --force --invert-paths --path <file>`.
    - filter-repo removes `origin` when it finishes. Add it back: `git remote add origin https://github.com/oleksandr-usenko/personal.git`.

    Every commit id changes, which is harmless while nothing is pushed.
  - **Start from one squashed commit.** Simpler, and it drops all of it at once, but it loses that history.
- [ ] **(Claude) Check that no file or commit holds a phone number:**

  ```sh
  git log -p --all --format= -- . ':(exclude)pnpm-lock.yaml' | grep -E '^[+-]' | grep -v -E '^(\+\+\+|---) ' \
    | grep -E '(\+[0-9]{1,3}[ -]?)?([0-9][ -]?){9,}'
  ```

  Expected: one hit, the coordinates in a mockup's SVG. Also check that the source CV PDF was never committed: `git log --all --name-only | grep -i resume` prints nothing.

## 2. Content only you can confirm (site spec §11)

- [x] Read `/`, `/cv` and the PDF end to end against your own CV. Done on 2026-12-16: Claude checked every role, date, bullet, stack, skill, education entry and language against the source CV, and they match; the links load. You accepted the drafted copy as written. What was checked:
  - every role, date and bullet, which were transcribed by hand;
  - the links to apunterra.com and lessonberg.com;
  - each project's stack (Lessonberg's lists PostgreSQL and the Claude API);
  - the case studies' problem, what you built and the outcome. Drafted by Claude; accepted as written on 2026-12-16.
- [x] The headline in `src/data/cv.ts` (`identity.headline`): confirmed on 2026-12-16, with the Acteamo project's role and the rewrites proof corrected to match the CV.
- [x] The skill tiers (core, strong, working) and the tags on the home page.
- [x] Apunterra's status line, which says it is in App Store review.
- [x] The projects intro ("The first two are whole products I built alone. The other two are work from my jobs."). Drafted by Claude; accepted as written on 2026-12-16.
- [x] The reply promise, "I'll reply within a day or two", in the contact section's intro and in the message a sender sees (site spec §8): kept as written on 2026-12-16.
- [x] The GitHub link in the footer, which your CV doesn't have: kept on 2026-12-16.
- [x] **(Claude)** Once you've confirmed everything above, remove the one draft comment left in the code: the one in `src/data/cv.ts` that calls the case studies a draft. (The headline's markers went when you confirmed it.)
- [x] **(Claude)** If anything changed, run `pnpm build && pnpm assets`. Then open `public/og/home.png` and `public/oleksandr-usenko-cv.pdf` and look at them before committing. The tests fail when the social image's text is stale, but only your eyes check how it looks.

## 3. GitHub

- [x] **(you)** Create the repository: `oleksandr-usenko/personal` exists, empty and public, and is `origin` in the local clone.
- [ ] **(you, optional)** Make it private until CI's first run is green, so a red first run stays out of view.
- [ ] **(Claude)** Push `main` to it once you say so.
- [ ] Check that CI goes green in the Actions tab. It runs the type check, unit tests, build, end-to-end tests, build checks, the check that the committed PDF and social image are current, and Lighthouse.

## 4. Domain and Vercel (you)

- [ ] Buy `oleksandr-usenko.com`, at any registrar or through Vercel Domains.
- [ ] In Vercel, choose Add New, then Project, and import the repository. Use the Astro framework preset.
- [ ] In the project's settings:
  - Node.js version: 24.x.
  - Functions: a maximum duration of at least 15 seconds (the Mailgun call gives up after 10).
  - Region: Frankfurt (`fra1`), next to Mailgun's EU servers.
- [ ] Add these environment variables for **Production**:

  | Name | Value |
  | --- | --- |
  | `MAILGUN_API_KEY` | the domain's sending key, marked Sensitive |
  | `MAILGUN_DOMAIN` | `mg.oleksandr-usenko.com` |
  | `MAILGUN_REGION` | `eu` |
  | `CONTACT_TO_EMAIL` | the inbox that receives the messages |
  | `CONTACT_FROM_EMAIL` | `Site contact <contact@mg.oleksandr-usenko.com>` |

  Leave `CONTACT_DRY_RUN` unset: a production build with it turned on stops on purpose. `CONTACT_RATE_LIMIT` is optional; the default is 5 messages per sender per 10 minutes.
- [ ] Add the same public values for **Preview**, plus `CONTACT_DRY_RUN=true` and any non-empty `MAILGUN_API_KEY` such as `preview-dry-run`. The build refuses to run without a key, and a dry run never uses it. Without these, every preview build fails.
- [ ] Under Domains, add `oleksandr-usenko.com` and `www.oleksandr-usenko.com` redirecting to it. Add the DNS records Vercel shows at your registrar, and wait for "Valid Configuration".

## 5. Mailgun (you)

- [ ] Check that your Mailgun plan allows a second sending domain next to Lessonberg's. **If it doesn't, stop here.** We then choose another path, either sending through Lessonberg's domain or using a different provider. That changes `MAILGUN_DOMAIN` and `CONTACT_FROM_EMAIL`.
- [ ] Add the sending domain `mg.oleksandr-usenko.com` in the **EU** region. Add the SPF and DKIM TXT records and the MX records it shows, then wait for "Verified". Leave click and open tracking off; the site also sends `o:tracking=no`.
- [ ] Create a sending API key for this domain and set it as `MAILGUN_API_KEY` in Vercel. Then redeploy.
- [ ] Optional: add a DMARC record for the root domain, starting with `p=none`.

## 6. Analytics (your choice)

- [ ] In the Vercel project, open Analytics and check whether Web Analytics is included in the Hobby plan.
  - If it is and you want it, enable it and tell Claude. Claude turns on the Vercel adapter's `webAnalytics` option, makes `pnpm check:build` count the script Vercel serves at `/_vercel/insights/script.js`, which isn't in the build, and checks that the privacy note under the form still holds.
  - If it isn't, skip this step. The site needs no analytics to work.

## 7. Checks on the live site (you, with Claude)

- [ ] Send a real message through the form at `https://oleksandr-usenko.com/#contact`. It must arrive in your inbox, and Reply must go to the sender's address. This also proves the dry run is off and the key works.
- [ ] Turn JavaScript off and send again. You land on `/contact/sent`.
- [ ] On `/cv`, choose "Download CV (PDF)". The PDF opens, runs to two pages, and is the current one.
- [ ] Run PageSpeed Insights in mobile mode on `/` and `/cv`. Every category should score 95 or more.
- [ ] Paste `https://oleksandr-usenko.com` into LinkedIn's Post Inspector. The preview shows the social image with the current headline.
- [ ] `/sitemap-index.xml` leads to a sitemap that lists only `/` and `/cv`.
- [ ] `/no-such-page` shows the 404 page, and the browser tab shows the gold monogram.
- [ ] `/cv` and `/contact/sent` load directly, without redirecting to an address that ends in a slash.
- [ ] In Vercel, Logs show no errors from the test messages.

## 8. After launch

- [ ] Put the link on LinkedIn, on your GitHub profile and in applications.
- [ ] To change a fact later, edit `src/data/cv.ts`, run `pnpm build && pnpm assets`, and commit the PDF and the social image with the change. The tests fail if the social image is stale, and CI fails if either file no longer matches the site.

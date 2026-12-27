# Launching oleksandr-usenko.com

A checklist for taking phase 1 live: the main site, `/cv` with its PDF, and the contact form. §8 is the release of phase 2, the character sheet, §9 that of the Spanish pages and §10 that of the Ukrainian one. Steps marked **(you)** are Oleksandr's own: accounts, payments, DNS. Steps marked **(Claude)** are repository work Claude does once Oleksandr says go. Nothing is pushed, merged or made public without that go-ahead.

## 1. Before the first push

The GitHub repository is already public, so the first push publishes everything in it, history included. Do these in order. (All done before the first push, on 2026-12-17.)

- [x] **(you) Decide what stays public** (site spec §15). You kept all of it as it is. Everything in the repo was written to be public, but these are yours to decide:
  - Your email address is in plain text in `src/data/cv.ts`, the tests and the phase 1 plan, and the committed PDF links to it. The site's HTML hides it from scrapers; a public repo doesn't. Keep it, or swap it for a forwarding address.
  - `CLAUDE.md`'s "Working with agents" section names the AI models and how they split the work. Keep it as evidence of the workflow, or cut it.
  - `docs/design/mockups/cv-swiss-grid.png` and `formal-directions.html` show the brainstorming tool's frame and prompt around the designs. Keep, crop or remove them.
  - Spec §14 lists the calls Claude made on your behalf, such as making these docs public. Overrule any you disagree with.
  - Then re-read `docs/`, `CLAUDE.md` and `.claude/rules/` for anything else.
- [x] **(Claude)** Make the changes you decided, on the branch. None were needed. A swapped email address also needs `pnpm build && pnpm assets`, with the new PDF committed.
- [x] **(Claude) Merge** the `worktree-phase-1` branch into `main`, then remove the worktree.
- [x] **(you) Decide what happens to git history.** You chose to rewrite it, and it was rewritten with `git-filter-repo`. Older commits held what the files no longer do:
  - the local path to the source CV PDF, in spec §4 and the phase 1 plan, removed in "docs: prepare for public repo";
  - a private detail about Lessonberg's users and two notes from the design conversation, in the spec and this runbook, removed in "fix: final review: dry-run guard reads .env, launch checklist names its checks";
  - whatever the first step removed.

  Pick one:
  - **Rewrite history (recommended).** The history that shows the spec-driven workflow stays. It needs `git-filter-repo` installed, and runs on `main` in the main checkout once no worktree is left:
    - Write a replacements file outside the repo, one line per removed text, as `old text==>[removed]`, then run `git filter-repo --force --replace-text <file>`.
    - A removed file, such as a mockup, also needs `git filter-repo --force --invert-paths --path <file>`.
    - filter-repo removes `origin` when it finishes. Add it back: `git remote add origin https://github.com/oleksandr-usenko/personal.git`.

    Every commit id changes, which was harmless only because nothing had been pushed yet. Now that `main` is public, a rewrite would need a force push.
  - **Start from one squashed commit.** Simpler, and it drops all of it at once, but it loses that history.
- [x] **(Claude) Check that no file or commit holds a phone number:**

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
- [x] Apunterra's status line, which says where the app stands.
- [x] The projects intro ("The first two are whole products I built alone. The other two are work from my jobs."). Drafted by Claude; accepted as written on 2026-12-16.
- [x] The reply promise, "I'll reply within a day or two", in the contact section's intro and in the message a sender sees (site spec §8): kept as written on 2026-12-16.
- [x] The GitHub link in the footer, which your CV doesn't have: kept on 2026-12-16.
- [x] **(Claude)** Once you've confirmed everything above, remove the one draft comment left in the code: the one in `src/data/cv.ts` that calls the case studies a draft. (The headline's markers went when you confirmed it.)
- [x] **(Claude)** If anything changed, run `pnpm build && pnpm assets`. Then open both PDFs, `public/oleksandr-usenko-cv.pdf` and `public/oleksandr-usenko-cv-es.pdf`, and the four social images, `home.png`, `home-es.png`, `home-uk.png` and `fantasy.png` in `public/og/`, and look at them before committing. The tests fail when a social image's text is stale, but only your eyes check how it looks.

## 3. GitHub

- [x] **(you)** Create the repository: `oleksandr-usenko/personal` exists, is public, and is `origin` in the local clone.
- [x] **(you, optional)** Make it private until CI's first run is green, so a red first run stays out of view. Skipped.
- [x] **(Claude)** Push `main` to it once you say so.
- [x] Check that CI goes green in the Actions tab. It runs the type check, unit tests, build, end-to-end tests, build checks, the check that the committed PDF and social images are current, and Lighthouse.

## 4. Domain and Vercel (you)

- [x] Buy `oleksandr-usenko.com`, at any registrar or through Vercel Domains.
- [x] In Vercel, choose Add New, then Project, and import the repository. Use the Astro framework preset.
- In the project's settings (the project's own Settings tab, not the team's):
  - [x] Under Functions, Function Region: Frankfurt (`fra1`), next to Mailgun's EU servers (set on 2026-12-18). A region change reaches only a new deployment, so redeploy after it. The `x-vercel-id` header of an answer from `/api/contact` names the function's region after the edge's, as in `cdg1::fra1::…`.
  - [x] Under Functions, a maximum duration of at least 15 seconds (the Mailgun call gives up after 10). Confirmed on 2026-12-18.
  - The Node.js version setting has no effect: `engines.node` in `package.json` (`26.x`) takes precedence over it, so Vercel builds and runs the function on Node 26, the version `.nvmrc` gives CI.
- [x] Add these environment variables for **Production** (done on 2026-12-17; §7's test message proved them):

  | Name | Value |
  | --- | --- |
  | `MAILGUN_API_KEY` | the site's own sending key for `lessonberg.com` (create it in §5 first), marked Sensitive |
  | `MAILGUN_DOMAIN` | `lessonberg.com` |
  | `MAILGUN_REGION` | `eu` |
  | `CONTACT_TO_EMAIL` | the inbox that receives the messages |
  | `CONTACT_FROM_EMAIL` | `Site contact <contact@lessonberg.com>` |

  Leave `CONTACT_DRY_RUN` unset: a production build with it turned on stops on purpose. `CONTACT_RATE_LIMIT` is optional; the default is 5 messages per sender per 10 minutes.
- [ ] Optional until a branch or pull request is pushed, since only those get preview builds and `main` always builds for production: add the same public values for **Preview**, plus `CONTACT_DRY_RUN=true` and any non-empty `MAILGUN_API_KEY` such as `preview-dry-run`. The build refuses to run without a key, and a dry run never uses it. Without these, every preview build fails, which leaves production untouched.
- [x] Under Domains, add `oleksandr-usenko.com` and `www.oleksandr-usenko.com` redirecting to it. Add the DNS records Vercel shows at your registrar, and wait for "Valid Configuration" (done on 2026-12-18). Two things to watch:
  - GoDaddy keeps a default `A @ Parked` record beside the one Vercel asks for, so the bare domain also answers with GoDaddy's parking addresses, and a visit can land on the parking page. Delete it.
  - Vercel may set the redirect up the other way round, with `oleksandr-usenko.com` redirecting to `www`. Every page's canonical address, the sitemap and the social cards use the bare domain (`SITE_URL`), so `www` is the one that redirects, with a 308.

## 5. Mailgun (you)

The form sends through Lessonberg's Mailgun domain, `lessonberg.com`, for now (site spec §8). The site's own domain needs no mail records.

- [x] Choose the sending domain: Lessonberg's, rather than a second Mailgun domain (decided on 2026-12-17).
- [x] In the Mailgun account that holds `lessonberg.com`, create a new **domain sending key** for that domain, named for this site. Don't reuse Lessonberg's key: one of the site's own can be revoked without touching Lessonberg. Set it as `MAILGUN_API_KEY` for Production in Vercel, marked Sensitive.
- [x] Check that `MAILGUN_DOMAIN` is the domain's name exactly as Mailgun's Domains list shows it, and that `CONTACT_FROM_EMAIL` is an address on that same domain, so the sender matches the domain Mailgun signs the messages with. Then redeploy: a changed value, the key included, reaches only a new deployment.
- A wrong domain, region or key still builds and deploys. It shows only when a message is sent, as "Mailgun refused the email" in Vercel's logs, so §7's test message is the real check.
- Spam that gets past the honeypot arrives from `lessonberg.com`. Delete it rather than reporting it as spam: reports count against the domain Lessonberg's own emails come from.
- If messages stop arriving while Vercel's logs show no error, look at the domain's suppressions and logs in Mailgun. Bounces, unsubscribes and spam complaints are kept per domain, so your inbox could be on `lessonberg.com`'s list, and Mailgun would accept each message and then drop it.
- To give the site a domain of its own later, add `mg.oleksandr-usenko.com` in the EU region in a Mailgun account that allows another domain, add the records it shows, and change `MAILGUN_DOMAIN`, `CONTACT_FROM_EMAIL` and the key. The code doesn't change.

## 6. Analytics (your choice)

- [ ] In the Vercel project, open Analytics and check whether Web Analytics is included in the Hobby plan.
  - If it is and you want it, enable it and tell Claude. Claude turns on the Vercel adapter's `webAnalytics` option, makes `pnpm check:build` count the script Vercel serves at `/_vercel/insights/script.js`, which isn't in the build, and checks that the privacy note under the form still holds.
  - If it isn't, skip this step. The site needs no analytics to work.

## 7. Checks on the live site (you, with Claude)

- [x] Send a real message through the form at `https://oleksandr-usenko.com/#contact`. It must arrive in your inbox, and Reply must go to the sender's address. This also proves the dry run is off and the key works.
- [x] Turn JavaScript off and send again. You land on `/contact/sent`.
- [x] On `/cv`, choose "Download CV (PDF)". The PDF opens, runs to two pages, and is the current one.
- [x] Run PageSpeed Insights in mobile mode on `/` and `/cv`. Every category should score 95 or more.
- [x] Paste `https://oleksandr-usenko.com` into LinkedIn's Post Inspector. The preview shows the social image with the current headline.
- [x] `/sitemap-index.xml` leads to a sitemap that lists only `/` and `/cv`.
- [x] `/no-such-page` shows the 404 page, and the browser tab shows the gold monogram.
- [x] `/cv` and `/contact/sent` load directly, without redirecting to an address that ends in a slash.
- [x] In Vercel, Logs show no errors from the test messages (checked on 2026-12-18, after the first one). Each honeypot hit is logged on purpose and shows up among the project's errors as "the honeypot was filled".

## 8. Phase 2 release

The character sheet, `/fantasy` and its tabs, and the Formal | Fantasy switch on the home page.

Before the merge:

- [ ] **(you)** In Vercel, check that the **Preview** environment has the variables of §4, `CONTACT_DRY_RUN=true` among them. Without that one, a form sent from the preview sends a real email. If you add or change a variable, redeploy the preview before the steps below: a changed variable reaches only a new deployment.
- [ ] **(you)** On the preview, logged in to Vercel, switch to fantasy for the first time, on a phone and on your computer, before the steps below open the sheet there. A browser that has already opened the sheet shows no first play. So use a phone that never has, and on the computer a new browser profile, not a private window of one that has; the new profile has to log in to Vercel first. The page should dissolve into gold and the sheet come out of it, with no long pause.
- [x] **(you)** Sign off the calls in site spec §14: read the ones made while planning and building phase 2, and overrule any you disagree with. Claude then changes the spec's lines that call them unchecked. Accepted on 2026-12-23, with the go-ahead for the release.
- [ ] **(you)** On the preview, logged in to Vercel, open `/fantasy/error?reason=rate_limited` and `/contact/error?reason=invalid`, and on a preview that has the Spanish pages (§9) `/es/contact/error?reason=invalid` too, and look. The function renders them when they are asked for, so no automated check sees them as built. The first should look like the sheet and the others like the main site, each with its message, your email address and a link back to the form; the Spanish one says all of it in Spanish.
  - Opening them sends nothing.
- [ ] **(you)** Open the fantasy pages on a phone: each tab, an item's tooltip, the Guild invite form, and the switch both ways. An iPhone if you can: nobody has tried the sheet on one, or in Safari. With the dry run set, the Guild invite answers and sends nothing.

The merge:

- [x] **(Claude)** On your go-ahead, merge `phase-2` into `main`. Vercel deploys `main` to production. Check that GitHub's run and the deployment are both green. Released on 2026-12-23.

After the release:

- [ ] **(you)** Send one real invite from the character sheet, then turn JavaScript off and send another. The first says "Invite sent." under the form, the second lands on `/fantasy/sent`. Both must arrive in your inbox with the line "Form: Fantasy sheet".
- [ ] **(you)** Run PageSpeed Insights in mobile mode on `/fantasy`. Performance, Accessibility and Best Practices should each score 95 or more. SEO shows about 66, because the sheet is kept out of search on purpose; the only check it fails should be "Page is blocked from indexing".
- [ ] **(you)** Paste `https://oleksandr-usenko.com/fantasy` into LinkedIn's Post Inspector. The preview shows the character sheet's image, not the home page's.
- [ ] **(you)** In Vercel, Logs show no errors from these steps.
- [x] **(Claude)** Measure what the low-priority hint on the character's photo costs a visitor (ADR 3): on the live site, on a desktop screen, at 1.6 and at 10 Mbit/s, with the hint and without it. If the hint makes the photo appear more than 100 ms later at the median at either speed, it goes, and `/fantasy` gets under its LCP budget another way. Then write the figure into ADR 3. Measured on 2026-12-23: at most 14 ms later at the median, so it stays. The lines ran at about 1.1 and 1.5 Mbit/s, not 1.6 and 10; ADR 3 says why 10 would not change the answer.

## 9. The Spanish release

`/es`, `/es/cv` with its own PDF and social image, the contact form's result pages in Spanish, and the language codes EN and ES on the home pages and the CV pages. It is on the branch `translations`.

Before the merge:

- [ ] **(you)** Say go for the push. It publishes the branch, since the repository is public; `main` and the live site don't change.
- [ ] **(you)** In Vercel, check that the **Preview** environment has the variables of §4, `CONTACT_DRY_RUN=true` among them. The push makes a preview. Without the variables its build fails, which leaves production untouched; without that one, a form sent from the preview sends a real email.
- [ ] **(Claude)** Push `translations` and wait for GitHub's checks. Only they show the Spanish PDF as Linux prints it, where letters are a little wider: its second page has room for one more line, and `pnpm check:assets` fails on a third page. Then the text is tightened or the printed CV leaves a point out, and you choose.
- [ ] **(you)** On the preview, logged in to Vercel, look at `/es/contact/error?reason=invalid` (§8 says why by hand), and at `/es` and `/es/cv` on a phone.

The merge:

- [ ] **(Claude)** When the checks have passed on the branch, and on your go-ahead for the release, merge `translations` into `main` with `--no-ff`. Before pushing, check that `git diff translations main` prints nothing: then the merge commit holds exactly what GitHub tested. Vercel deploys `main` to production. Check that GitHub's run and the deployment are both green.

After the deploy, on the live site, by hand and with only a few loads:

- [ ] **(you)** `/es` and `/es/cv` open in Spanish, without redirecting to an address that ends in a slash.
- [ ] **(you)** On `/es/cv`, choose "Descargar CV (PDF)". The PDF opens, is in Spanish and runs to two pages.
- [ ] **(you)** Press the codes both ways, from `/es` to `/` and back, and on the CV pages too. Then switch to Fantasy from `/es` and back with "Formal": it leads to `/es`, not to `/`.
- [ ] **(you)** Send a real message through the form on `/es`. The page answers in Spanish, and the email arrives with the line "Language: Spanish".
- [ ] **(you)** `/sitemap-index.xml` leads to a sitemap that lists four pages: `/`, `/cv`, `/es` and `/es/cv`.

If something is wrong after the deploy, go back first and look for the cause afterwards:

1. **(you)** In Vercel, promote the last production deployment from before the merge. The site is as it was. If you use Instant Rollback for it instead, Vercel keeps later deployments of `main` off the domain until you promote one of them.
2. **(Claude)** On your go-ahead, undo the release on `main` and push: `git revert -m 1 <merge>`, one commit, because the release is one merge commit. Until then the next push to `main` would bring the Spanish pages back.

Links to `/es` and `/es/cv` that were already shared or indexed then lead to the 404 page, which is in English. To release again, Claude first reverts that revert and then merges the fix: merging the branch alone would bring back only what is new on it.

After the release:

- [ ] A fluent Spanish speaker reads all the Spanish (translations spec §5), on the sheet that `pnpm exec tsx scripts/translation-sheet.ts es` writes, and sends back what they would change.
- [ ] **(Claude)** Put the corrections in, run `pnpm build && pnpm assets`, look at the Spanish PDF's page count, and commit the text with the PDF and the image it changed.

## 10. The Ukrainian release

`/uk`, the home page in Ukrainian with its own social image and the contact form's result pages, and the code UA beside EN and ES on every home page. Its readers get the English CV and PDF, and every link to them says so. It is on the branch `ukrainian`. The same branch changes the other languages' home pages a little: their larger scripts load after the first paint (ADR 3), the bar takes one line only from 816 px, and the hero's headline leaves no word alone on its last line.

Before the merge:

- [ ] **(you)** Say go for the push. It publishes the branch, since the repository is public; `main` and the live site don't change. The push makes a preview, so check the **Preview** environment first, as in §9.
- [ ] **(Claude)** Push `ukrainian` and wait for GitHub's checks. Only they show the page as Linux draws it, where letters are a little wider: the bar and the headings were given a little room for that. And only they show that every letter comes from the page's own fonts there too.
- [ ] **(you)** On the preview, logged in to Vercel, look at `/uk/contact/error?reason=invalid` (§8 says why by hand). It is in Ukrainian, with your email address and a link back to the form.

The merge:

- [ ] **(Claude)** When the checks have passed on the branch, and on your go-ahead for the release, merge `ukrainian` into `main` with `--no-ff`. Before pushing, check that `git diff ukrainian main` prints nothing: then the merge commit holds exactly what GitHub tested. Vercel deploys `main` to production. Check that GitHub's run and the deployment are both green.

After the deploy, on the live site, by hand and with only a few loads:

- [ ] **(you)** Read `/uk` on a phone and on a computer. It opens without redirecting to an address that ends in a slash.
- [ ] **(you)** At a phone's width, press each language code, EN, ES and UA. Each opens the home page in its language. On a window 360 to 383 px wide the current language's code isn't there, on purpose.
- [ ] **(you)** From `/uk`, switch to Fantasy and come back with "Formal"; then open the CV and come back with its link at the top. You land on `/uk` both times. The CV itself is in English.
- [ ] **(you)** Send one message through the form on `/uk`, once. The page answers in Ukrainian, and the email arrives with the line "Language: Ukrainian".
- [ ] **(you)** Paste `https://oleksandr-usenko.com/uk` into a messenger. The card shows your name in Cyrillic letters.
- [ ] **(you)** `/sitemap-index.xml` leads to a sitemap that lists five pages: `/`, `/cv`, `/es`, `/es/cv` and `/uk`.

If something is wrong after the deploy, take the release back first and look for the cause afterwards:

1. **(Claude)** On your go-ahead, undo it on `main` and push: `git revert -m 1 <merge>`, one commit, because the release is one merge commit.
2. **(you)** In Vercel, check that the newest production deployment, the one that revert made, is the current one. After an Instant Rollback it wouldn't be: Vercel then keeps later deployments off the domain until you promote one.

That takes back the whole branch, the later loading of the scripts included. Links to `/uk` that were already shared or indexed then lead to the 404 page, which is in English. To release again, Claude first reverts that revert and then merges the fix, as in §9.

At any time, before the release or after it:

- [ ] **(you)** Read all the Ukrainian beside its English, on the sheet that `pnpm exec tsx scripts/translation-sheet.ts uk` writes to `.tmp/translations/uk.html`. Type a change beside a line, and the button copies them all.
- [ ] **(Claude)** Put the corrections in, run `pnpm build && pnpm assets`, and commit the text with the social image if it changed. A new letter or sign may mean making the font files again; a test says which character is missing.

## 11. After launch

- [ ] Put the link on LinkedIn, on your GitHub profile and in applications.
- [ ] To change a fact later, edit `src/data/cv.ts` and the Spanish and the Ukrainian made from it (`src/data/cv.es.ts` and `src/data/cv.uk.ts`; a test names the sentences to read again), run `pnpm build && pnpm assets`, and commit the PDFs and the social images whose content changed along with it. The tests fail if a social image is stale, and CI fails if any of the six files no longer matches the site.

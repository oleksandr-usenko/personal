import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { FANTASY_TABS } from '../../src/lib/fantasy/tabs';
import { expectEmailBesideForm, SWEEP } from '../helpers/direct-email';
import { twoFrames } from '../helpers/frames';
import { inviteReady } from '../helpers/invite';

// The Guild invite panel (site spec §7.1, §8): the site's contact form in the sheet's look, at the foot of every tab,
// reached from the character header's call to action. Its labels, privacy note and errors are the home form's, word
// for word; its button and success line are its own. It posts to the same function, naming itself, and a plain post
// lands on the fantasy result pages.

const SENT = "Invite sent. I'll reply within a day or two.";
const GENERIC = "Something went wrong and your message wasn't sent. Please email me directly.";
const RATE_LIMITED = 'Too many messages from your connection in a short time. Wait ten minutes, or email me directly.';
const EMAIL_ERROR = 'Enter an email address I can reply to.';
const PRIVACY = "I use what you send only to reply to you. It reaches me by email and isn't stored anywhere else.";
const API = '**/api/contact?form=fantasy';

const panel = (page: Page) => page.locator('#guild-invite');
const inviteForm = (page: Page) => panel(page).locator('form');
const call = (page: Page) =>
  page.locator('.character-header').getByRole('link', { name: 'Invite to guild', exact: true });

/** Opens `path`, failing on anything but a page: a test must never pass on the dev server's 404. */
async function visit(page: Page, path: string): Promise<void> {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(200);
}

/** Opens a tab and waits for the panel's scripts, which load after the first paint. */
async function visitEnhanced(page: Page, path: string): Promise<void> {
  await visit(page, path);
  await inviteReady(page);
}

async function fillValid(page: Page) {
  const form = inviteForm(page);
  await form.getByLabel('Name', { exact: true }).fill('Ada Lovelace');
  await form.getByLabel('Email', { exact: true }).fill('ada@example.test');
  await form.getByLabel('B2B contract').check();
  await form.getByLabel('Message', { exact: true }).fill('We are recruiting a senior frontend engineer.');
}

async function expectNoAxeViolations(page: Page, where: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations, where).toEqual([]);
}

test.describe('the Guild invite panel', () => {
  test('offers one invitation on every tab', async ({ page }) => {
    for (const { path } of FANTASY_TABS) {
      await visit(page, path);
      await expect(page.locator('.character-header a[href="#guild-invite"]'), path).toHaveCount(1);
      await expect(call(page), path).toHaveAttribute('href', '#guild-invite');
      await expect(page.getByText('Invite to group'), path).toHaveCount(0);
      // Always there, never behind a click: contact is the site's one job.
      await expect(panel(page), path).toBeVisible();
      await expect(inviteForm(page), path).toHaveCount(1);
    }
  });

  test('shows the form in plain words', async ({ page }) => {
    await visit(page, '/fantasy');
    await expect(page.getByRole('region', { name: 'Guild invite' })).toHaveAttribute('id', 'guild-invite');
    await expect(panel(page).getByRole('heading', { level: 2, name: 'Guild invite' })).toBeVisible();
    const form = inviteForm(page);
    await expect(form).toHaveAttribute('method', 'post');
    await expect(form).toHaveAttribute('action', '/api/contact?form=fantasy');
    for (const label of ['Name', 'Email', 'Message']) {
      await expect(form.getByLabel(label, { exact: true }), label).toBeVisible();
    }
    await expect(form.getByRole('group', { name: 'What is this about?' })).toBeVisible();
    await expect(form.getByLabel('Full-time role')).toBeChecked();
    await expect(form.getByRole('button', { name: 'Send invite' })).toBeVisible();
    await expect(panel(page).getByText(PRIVACY)).toBeVisible();
    await expect(panel(page).getByText('Or email me directly:')).toBeVisible();
    await expect(panel(page).locator('a[href^="mailto:"]')).toBeVisible();
  });

  test('keeps the email address on one line at every width', async ({ page }) => {
    await visit(page, '/fantasy');
    await expectEmailBesideForm(panel(page), SWEEP);
  });

  // The narrowest width with two columns, where the form gives way the most.
  test('keeps the email address on one line on every tab at 768px', async ({ page }) => {
    for (const { path } of FANTASY_TABS) {
      await visit(page, path);
      await test.step(path, () => expectEmailBesideForm(panel(page), [768]));
    }
  });

  test('leaves the topic to the visitor', async ({ page }) => {
    await visitEnhanced(page, '/fantasy');
    const form = inviteForm(page);
    const name = form.getByLabel('Name', { exact: true });

    await form.getByLabel('B2B contract').check();
    await call(page).click();
    await expect(name).toBeFocused();
    await expect(form.getByLabel('B2B contract')).toBeChecked();
    await expect(form.getByLabel('Full-time role')).not.toBeChecked();
    // Focus stays once the link's own jump is over: typing goes into the field.
    await twoFrames(page);
    await page.keyboard.type('Ada');
    await expect(name).toHaveValue('Ada');

    // A new page, where nobody has picked a topic yet, not a reload, which may bring the form back as it was left.
    await visitEnhanced(page, '/fantasy/raids');
    await call(page).click();
    await expect(name).toBeFocused();
    await expect(form.getByLabel('Full-time role')).toBeChecked();
  });

  test('highlights the panel on arrival', async ({ page }) => {
    await visitEnhanced(page, '/fantasy');
    await expect(panel(page)).not.toHaveAttribute('data-arrived');
    await call(page).click();
    await expect(panel(page)).toHaveAttribute('data-arrived', '');
    expect(await panel(page).evaluate((el) => getComputedStyle(el).animationName)).toBe('invite-arrive');

    // Once it has played, a second press plays it again.
    await expect.poll(() => panel(page).evaluate((el) => el.getAnimations().length), { timeout: 5_000 }).toBe(0);
    await call(page).click();
    expect(await panel(page).evaluate((el) => el.getAnimations().length)).toBe(1);

    // Nothing moves under reduced motion.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await visitEnhanced(page, '/fantasy');
    await call(page).click();
    await expect(panel(page)).toHaveAttribute('data-arrived', '');
    expect(await panel(page).evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  });

  test('sends in place', async ({ page }) => {
    await visitEnhanced(page, '/fantasy');
    const path = new URL(page.url()).pathname;
    await fillValid(page);
    const request = page.waitForRequest(
      (req) => req.method() === 'POST' && new URL(req.url()).pathname === '/api/contact',
    );
    await inviteForm(page).getByRole('button', { name: 'Send invite' }).click();

    expect(new URL((await request).url()).search).toBe('?form=fantasy');
    await expect(panel(page).getByText(SENT)).toBeVisible();
    await expect(inviteForm(page)).toBeHidden();
    expect(new URL(page.url()).pathname).toBe(path);
  });

  test('marks the fields the function rejected', async ({ page }) => {
    await page.route(API, (route) =>
      route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, error: 'invalid', fields: { email: EMAIL_ERROR } }),
      }),
    );
    await visitEnhanced(page, '/fantasy');
    await fillValid(page);
    await inviteForm(page).getByRole('button', { name: 'Send invite' }).click();

    const email = inviteForm(page).getByLabel('Email', { exact: true });
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription(EMAIL_ERROR);
    await expect(email).toBeFocused();
    await expect(inviteForm(page).getByLabel('Name', { exact: true })).not.toHaveAttribute('aria-invalid', 'true');
  });

  test('shows the generic error with the email when the function crashes', async ({ page }) => {
    await page.route(API, (route) => route.fulfill({ status: 500, contentType: 'text/html', body: '<html>boom</html>' }));
    await visitEnhanced(page, '/fantasy');
    await fillValid(page);
    await inviteForm(page).getByRole('button', { name: 'Send invite' }).click();

    const status = panel(page).locator('[role="status"]');
    await expect(status).toContainText(GENERIC);
    await expect(status.locator('a[href^="mailto:"]')).toBeVisible();
    await expect(page.getByText('boom')).toHaveCount(0);
  });

  test('double click sends one invite', async ({ page }) => {
    let requests = 0;
    // The answer waits until the test has looked at the button, however long that takes.
    const looked = Promise.withResolvers<void>();
    await page.route(API, async (route) => {
      requests += 1;
      await looked.promise;
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await visitEnhanced(page, '/fantasy');
    await fillValid(page);

    await inviteForm(page).getByRole('button', { name: 'Send invite' }).dblclick();
    // Soft, so that a button left enabled still gets its answer and the count below is checked too.
    await expect.soft(inviteForm(page).getByRole('button', { name: 'Sending…' })).toBeDisabled();
    looked.resolve();

    await expect(panel(page).getByText(SENT)).toBeVisible();
    expect(requests).toBe(1);
  });

  test('keeps the honeypot out of reach', async ({ page }) => {
    await visit(page, '/fantasy');
    const honeypot = panel(page).locator('[name="website"]');
    await expect(honeypot).toHaveAttribute('tabindex', '-1');
    await expect(honeypot).toHaveAttribute('autocomplete', 'off');
    await expect(panel(page).locator('label[for="contact-website"]')).toHaveText('Leave this field empty');
    await expect(honeypot).toHaveAttribute('data-1p-ignore', '');
    await expect(honeypot).toHaveAttribute('data-lpignore', 'true');
    await expect(honeypot).toHaveAttribute('data-bwignore', '');
    await expect(honeypot).toHaveAttribute('data-form-type', 'other');
    await expect(honeypot.locator('xpath=..')).toHaveAttribute('aria-hidden', 'true');

    await inviteForm(page).getByLabel('Name', { exact: true }).focus();
    for (let press = 0; press < 10; press++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement?.getAttribute('name'))).not.toBe('website');
    }
  });

  test('has no accessibility violations', async ({ page }) => {
    await visit(page, '/fantasy#guild-invite');
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await expectNoAxeViolations(page, `at ${width}px`);
    }
  });

  test('no horizontal overflow at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const path of ['/fantasy#guild-invite', '/fantasy/sent', '/fantasy/error?reason=invalid']) {
      await visit(page, path);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
    }
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('starts at full-time role and lands on the fantasy result page', async ({ page }) => {
    await visit(page, '/fantasy/raids');
    await expect(inviteForm(page).getByLabel('Full-time role')).toBeChecked();
    await fillValid(page);
    await inviteForm(page).getByRole('button', { name: 'Send invite' }).click();

    await expect(page).toHaveURL(/\/fantasy\/sent$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Invite sent.');
    await expect(page.getByRole('main').getByRole('link', { name: 'Back to the character sheet' })).toHaveAttribute(
      'href',
      '/fantasy',
    );
  });
});

test.describe('the result pages', () => {
  test("result pages stay out of search and keep the sheet's look", async ({ page }) => {
    const pages = [
      { path: '/fantasy/sent', title: 'Invite sent, Oleksandr Usenko', heading: 'Invite sent.' },
      { path: '/fantasy/error?reason=invalid', title: 'Invite not sent, Oleksandr Usenko', heading: 'Invite not sent.' },
    ];
    for (const { path, title, heading } of pages) {
      await visit(page, path);
      await expect(page, path).toHaveTitle(title);
      await expect(page.locator('h1'), path).toHaveText(heading);
      await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute('content', /noindex/);
      await expect(page.getByRole('navigation', { name: 'Character sheet' }), path).toBeVisible();
      // A page that reports on a message doesn't offer the form again.
      await expect(page.locator('.character-header'), path).toHaveCount(0);
      await expect(panel(page), path).toHaveCount(0);
      await expectNoAxeViolations(page, path);
    }
    await visit(page, '/fantasy/sent');
    await expect(page.getByRole('main').getByText("I'll reply within a day or two.")).toBeVisible();
  });

  test('error page says what went wrong', async ({ page }) => {
    await visit(page, '/fantasy/error?reason=rate_limited');
    const main = page.getByRole('main');
    await expect(main.getByText(RATE_LIMITED)).toBeVisible();
    await expect(main.locator('a[href^="mailto:"]')).toBeVisible();
    await expect(main.getByRole('link', { name: 'Back to the form' })).toHaveAttribute('href', '/fantasy#guild-invite');

    await visit(page, '/fantasy/error?reason=nonsense');
    await expect(page.getByRole('main').getByText(GENERIC)).toBeVisible();
  });
});

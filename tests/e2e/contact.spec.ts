import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectEmailBesideForm, SWEEP } from '../helpers/direct-email';
import { homeReady } from '../helpers/late';

const SUCCESS = "Message sent. I'll reply within a day or two.";
const GENERIC = "Something went wrong and your message wasn't sent. Please email me directly.";
const RATE_LIMITED =
  'Too many messages from your connection in a short time. Wait ten minutes, or email me directly.';
const EMAIL_ERROR = 'Enter an email address I can reply to.';
const PRIVACY = "I use what you send only to reply to you. It reaches me by email and isn't stored anywhere else.";

const contactForm = (page: Page) => page.locator('#contact form');

/** Opens the home page and waits for the form's script, which loads after the first paint. */
async function openEnhanced(page: Page) {
  await page.goto('/');
  await homeReady(page);
}

async function fillValid(page: Page) {
  const form = contactForm(page);
  await form.getByLabel('Name', { exact: true }).fill('Ada Lovelace');
  await form.getByLabel('Email', { exact: true }).fill('ada@example.test');
  await form.getByLabel('B2B contract').check();
  await form.getByLabel('Message', { exact: true }).fill('We have a senior frontend role for you.');
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
}

test.describe('contact section', () => {
  test('is where the header and the hero send people', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Contact' })).toHaveAttribute(
      'href',
      '/#contact',
    );
    await expect(page.getByRole('link', { name: 'Write to me' })).toHaveAttribute('href', '#contact');
    await expect(page.locator('#contact')).toHaveCount(1);
  });

  test('shows the form, the direct email and the privacy note', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('#contact');
    const form = contactForm(page);
    await expect(form).toHaveAttribute('method', 'post');
    await expect(form).toHaveAttribute('action', '/api/contact');
    await expect(form.getByLabel('Name', { exact: true })).toHaveAttribute('maxlength', '100');
    await expect(form.getByLabel('Email', { exact: true })).toHaveAttribute('type', 'email');
    await expect(form.getByRole('group', { name: 'What is this about?' })).toBeVisible();
    await expect(form.getByLabel('Full-time role')).toBeChecked();
    await expect(form.getByLabel('Something else')).not.toBeChecked();
    await expect(form.getByLabel('Message', { exact: true })).toHaveAttribute('minlength', '10');
    await expect(form.getByRole('button', { name: 'Send message' })).toBeVisible();
    await expect(section.getByText('Or email me directly:')).toBeVisible();
    await expect(section.locator('a[href="mailto:olexandr.usenko@gmail.com"]')).toBeVisible();
    await expect(section.getByText(PRIVACY)).toBeVisible();
  });

  test('keeps the email address on one line at every width', async ({ page }) => {
    await page.goto('/');
    await expectEmailBesideForm(page.locator('#contact'), SWEEP);
  });

  test('JS submit', async ({ page }) => {
    await openEnhanced(page);
    const before = page.url();
    await fillValid(page);
    await contactForm(page).getByRole('button', { name: 'Send message' }).click();

    await expect(page.getByText(SUCCESS)).toBeVisible();
    await expect(contactForm(page)).toBeHidden();
    expect(page.url()).toBe(before);
  });

  test('invalid server response', async ({ page }) => {
    await page.route('/api/contact', (route) =>
      route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, error: 'invalid', fields: { email: EMAIL_ERROR } }),
      }),
    );
    await openEnhanced(page);
    await fillValid(page);
    await contactForm(page).getByRole('button', { name: 'Send message' }).click();

    const email = contactForm(page).getByLabel('Email', { exact: true });
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription(EMAIL_ERROR);
    await expect(email).toBeFocused();
    await expect(contactForm(page).getByLabel('Name', { exact: true })).not.toHaveAttribute('aria-invalid', 'true');
  });

  test('double click sends one request', async ({ page }) => {
    let requests = 0;
    // The answer waits until the test has looked at the button, however long that takes.
    const looked = Promise.withResolvers<void>();
    await page.route('/api/contact', async (route) => {
      requests += 1;
      await looked.promise;
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await openEnhanced(page);
    await fillValid(page);

    await contactForm(page).getByRole('button', { name: 'Send message' }).dblclick();
    // Soft, so that a button left enabled still gets its answer and the count below is checked too.
    await expect.soft(contactForm(page).getByRole('button', { name: 'Sending…' })).toBeDisabled();
    looked.resolve();

    await expect(page.getByText(SUCCESS)).toBeVisible();
    expect(requests).toBe(1);
  });

  test('server crash shows the generic error', async ({ page }) => {
    await page.route('/api/contact', (route) =>
      route.fulfill({ status: 500, contentType: 'text/html', body: '<html>boom</html>' }),
    );
    await openEnhanced(page);
    await fillValid(page);
    const button = contactForm(page).getByRole('button', { name: 'Send message' });
    await button.focus();
    await page.keyboard.press('Enter');

    const status = page.locator('#contact [role="status"]');
    await expect(status).toContainText(GENERIC);
    await expect(status.locator('a[href="mailto:olexandr.usenko@gmail.com"]')).toBeVisible();
    await expect(page.getByText('boom')).toHaveCount(0);
    await expect(button).toBeEnabled();
    // Disabling the button while sending drops its focus; a keyboard user gets it back, ready to try again.
    await expect(button).toBeFocused();
  });

  test('rate limit and mail failures say so, with the email', async ({ page }) => {
    let answer = { ok: false, error: 'rate_limited' };
    await page.route('/api/contact', (route) =>
      route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify(answer) }),
    );
    await openEnhanced(page);
    await fillValid(page);
    const status = page.locator('#contact [role="status"]');

    await contactForm(page).getByRole('button', { name: 'Send message' }).click();
    await expect(status).toContainText(RATE_LIMITED);
    await expect(status.locator('a[href^="mailto:"]')).toBeVisible();

    answer = { ok: false, error: 'send_failed' };
    await contactForm(page).getByRole('button', { name: 'Send message' }).click();
    await expect(status).toContainText("The mail service didn't accept your message. Please email me directly.");
    await expect(status.locator('a[href^="mailto:"]')).toBeVisible();
  });

  test('honeypot field', async ({ page }) => {
    await page.goto('/');
    const honeypot = page.locator('[name="website"]');
    await expect(honeypot).toHaveAttribute('tabindex', '-1');
    await expect(honeypot).toHaveAttribute('autocomplete', 'off');
    // Password managers fill a field called "Website" from an identity; these tell the common ones to skip it,
    // and the label tells a person who meets it without CSS.
    await expect(page.locator('label[for="contact-website"]')).toHaveText('Leave this field empty');
    await expect(honeypot).toHaveAttribute('data-1p-ignore', '');
    await expect(honeypot).toHaveAttribute('data-lpignore', 'true');
    await expect(honeypot).toHaveAttribute('data-bwignore', '');
    await expect(honeypot).toHaveAttribute('data-form-type', 'other');

    await contactForm(page).getByLabel('Name', { exact: true }).focus();
    for (let press = 0; press < 10; press++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement?.getAttribute('name'))).not.toBe('website');
    }
  });

  test('keeps the honeypot off-screen', async ({ page }) => {
    await page.goto('/');
    const wrapper = page.locator('[name="website"]').locator('xpath=..');
    await expect(wrapper).toHaveAttribute('aria-hidden', 'true');
    const box = await wrapper.boundingBox();
    expect(box!.x + box!.width).toBeLessThan(0);
  });

  test('has no accessibility violations', async ({ page }) => {
    await page.goto('/#contact');
    await expectNoAxeViolations(page);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('no-JS submit', async ({ page }) => {
    await page.goto('/');
    await fillValid(page);
    await contactForm(page).getByRole('button', { name: 'Send message' }).click();

    await expect(page).toHaveURL(/\/contact\/sent$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Message sent.');
    await expect(page.getByText("I'll reply within a day or two.")).toBeVisible();
  });
});

test.describe('result pages', () => {
  test('sent page links home and stays out of search', async ({ page }) => {
    await page.goto('/contact/sent');
    await expect(page.getByRole('main').getByRole('link', { name: 'Back to the home page' })).toHaveAttribute('href', '/');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expectNoAxeViolations(page);
  });

  test('error page', async ({ page }) => {
    await page.goto('/contact/error?reason=rate_limited');
    const main = page.getByRole('main');
    await expect(main.getByText(RATE_LIMITED)).toBeVisible();
    await expect(main.locator('a[href="mailto:olexandr.usenko@gmail.com"]')).toBeVisible();
    await expect(main.getByRole('link', { name: 'Back to the form' })).toHaveAttribute('href', '/#contact');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    await page.goto('/contact/error?reason=nonsense');
    await expect(page.getByRole('main').getByText(GENERIC)).toBeVisible();
  });

  test('error page has no accessibility violations', async ({ page }) => {
    await page.goto('/contact/error?reason=invalid');
    await expectNoAxeViolations(page);
  });
});

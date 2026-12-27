/**
 * Sends the contact form in place. Without this script the form still works: a plain POST, then a result page. The
 * endpoint's JSON contract is `handler.ts`'s. This is one script for both forms and every language, so it holds no words
 * and imports nothing that has any: the page renders each line it shows into the status element (`statusWords`,
 * `forms.ts`), and the endpoint words what is wrong with a field.
 */

type FieldName = 'name' | 'email' | 'topic' | 'message';
const FIELDS: readonly FieldName[] = ['name', 'email', 'topic', 'message'];

interface ContactAnswer {
  ok: boolean;
  error?: string;
  fields?: Partial<Record<FieldName, string>>;
}

function isAnswer(value: unknown): value is ContactAnswer {
  return typeof value === 'object' && value !== null && typeof (value as { ok?: unknown }).ok === 'boolean';
}

/** The endpoint's answer, or null when there is none to read: a network failure, or a page that isn't JSON. */
async function send(form: HTMLFormElement): Promise<ContactAnswer | null> {
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { accept: 'application/json' },
      body: new FormData(form),
    });
    const body: unknown = await response.json();
    return isAnswer(body) ? body : null;
  } catch {
    return null;
  }
}

/** The inputs a field name stands for: one, or a radio group's every option. */
function controls(form: HTMLFormElement, field: FieldName): HTMLInputElement[] | HTMLTextAreaElement[] {
  const item = form.elements.namedItem(field);
  if (item instanceof RadioNodeList) return [...item].filter((node) => node instanceof HTMLInputElement);
  if (item instanceof HTMLInputElement) return [item];
  if (item instanceof HTMLTextAreaElement) return [item];
  return [];
}

function errorElement(form: HTMLFormElement, field: FieldName): HTMLElement | null {
  return form.querySelector<HTMLElement>(`#contact-${field}-error`);
}

function clearFieldErrors(form: HTMLFormElement): void {
  for (const field of FIELDS) {
    const error = errorElement(form, field);
    if (error) {
      error.hidden = true;
      error.textContent = '';
    }
    for (const control of controls(form, field)) {
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
    }
  }
}

/** Marks each field the endpoint rejected and focuses the first. Returns how many it marked. */
function showFieldErrors(form: HTMLFormElement, fields: Partial<Record<FieldName, string>>): number {
  let first: HTMLElement | undefined;
  let marked = 0;
  for (const field of FIELDS) {
    const message = fields[field];
    const error = errorElement(form, field);
    const inputs: HTMLElement[] = [...controls(form, field)];
    if (!message || !error || inputs.length === 0) continue;
    error.textContent = message;
    error.hidden = false;
    for (const input of inputs) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
    }
    first ??= inputs.find((input) => input instanceof HTMLInputElement && input.checked) ?? inputs[0];
    marked += 1;
  }
  first?.focus();
  return marked;
}

/** The line for a failure, of those the status element holds; one the endpoint didn't name gets the generic line. */
function errorLine({ dataset }: HTMLElement, error: string | undefined): string {
  if (error === 'rate_limited') return dataset.errorRateLimited ?? '';
  if (error === 'send_failed') return dataset.errorSendFailed ?? '';
  return dataset.errorGeneric ?? '';
}

/** An error line followed by the email address as a link, so there is always another way to write. */
function showError(status: HTMLElement, message: string): void {
  const { emailUser, emailDomain } = status.dataset;
  if (!emailUser || !emailDomain) {
    status.textContent = message;
    return;
  }
  const address = `${emailUser}@${emailDomain}`;
  const link = document.createElement('a');
  link.href = `mailto:${address}`;
  link.textContent = address;
  status.replaceChildren(`${message} `, link);
}

/** Has the form send in place from here on, which `data-enhanced` on it says. */
export function enhanceContactForm(form: HTMLFormElement, status: HTMLElement): void {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!button) return;
  const label = button.textContent ?? '';
  let sending = false;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    // The button is disabled at once, but Enter in a field could still submit a second time.
    if (sending) return;
    sending = true;
    // Disabling the button drops its focus to the page; remember it, to give it back if the visitor must retry.
    const hadFocus = document.activeElement === button;
    button.disabled = true;
    button.textContent = status.dataset.sending ?? label;
    clearFieldErrors(form);
    status.replaceChildren();

    const answer = await send(form);

    sending = false;
    button.disabled = false;
    button.textContent = label;
    if (hadFocus) button.focus();

    if (answer?.ok) {
      form.hidden = true;
      status.textContent = status.dataset.sentMessage ?? '';
      // The button that had focus is gone: hand focus to the message rather than to the page.
      status.tabIndex = -1;
      status.focus();
      return;
    }
    if (answer?.error === 'invalid' && answer.fields && showFieldErrors(form, answer.fields) > 0) return;
    showError(status, errorLine(status, answer?.error));
  });
  form.dataset.enhanced = '';
}

const form = document.querySelector<HTMLFormElement>('form[data-contact-form]');
const status = document.querySelector<HTMLElement>('[data-contact-status]');
if (form && status) enhanceContactForm(form, status);

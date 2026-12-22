import { CONTACT_FORMS, contactFormId, type ContactFormId } from './forms';
import type { OutgoingEmail } from './mailgun';
import { TOPIC_LABELS, validateContact, type FieldErrors } from './validate';

export interface ContactDeps {
  send(email: OutgoingEmail): Promise<void>;
  limiter: { hit(key: string): boolean };
  to: string;
  from: string;
  log: (message: string) => void;
}

type ContactError = 'rate_limited' | 'invalid' | 'send_failed';

const STATUS: Record<ContactError, number> = { rate_limited: 429, invalid: 422, send_failed: 502 };

/** The line the email gets after its topic, so a message says which form it came from; the site's form adds none. */
const FORM_LINE: Record<ContactFormId, string> = { site: '', fantasy: 'Form: Fantasy sheet\n' };

function redirect(location: string): Response {
  return new Response(null, { status: 303, headers: { location } });
}

function success(json: boolean, form: ContactFormId): Response {
  return json ? Response.json({ ok: true }) : redirect(CONTACT_FORMS[form].sent);
}

function failure(json: boolean, form: ContactFormId, error: ContactError, fields?: FieldErrors): Response {
  if (!json) return redirect(`${CONTACT_FORMS[form].error}?reason=${error}`);
  return Response.json({ ok: false, error, ...(fields ? { fields } : {}) }, { status: STATUS[error] });
}

/** The form's text fields. A body that isn't form data reads as no fields, which validation then rejects. */
async function readFields(request: Request): Promise<Record<string, string>> {
  try {
    const form = await request.formData();
    const fields: Record<string, string> = {};
    for (const [key, value] of form) {
      if (typeof value === 'string') fields[key] = value;
    }
    return fields;
  } catch {
    return {};
  }
}

/** A header value must stay on one line, or a name like "Eve\r\nBcc: …" would add headers. */
function oneLine(value: string): string {
  return value.replace(/[\r\n]/g, ' ');
}

/**
 * Answers a contact form post. A script that asks for JSON gets JSON; a plain form post gets a 303 to a result page of
 * the form that posted, so the form works without JavaScript.
 */
export async function handleContact(request: Request, clientIp: string, deps: ContactDeps): Promise<Response> {
  // Read from the address, not the body, because the rate limit answers before the body is read. Only a name on the
  // fixed list counts, so every page this answers with is one of the forms' own.
  const form = contactFormId(new URL(request.url).searchParams.get('form'));
  const json = (request.headers.get('accept') ?? '').includes('application/json');

  if (!deps.limiter.hit(clientIp)) return failure(json, form, 'rate_limited');

  const fields = await readFields(request);
  // The honeypot: a field people never see, so only a bot fills it in. It is told it succeeded.
  if ((fields.website ?? '') !== '') {
    // Logged without the visitor's details: if autofill ever fills it for a person, this line is the only trace.
    deps.log('Contact form: the honeypot was filled, so the message was dropped');
    return success(json, form);
  }

  const result = validateContact(fields);
  if (!result.ok) return failure(json, form, 'invalid', result.errors);

  const { name, email, topic, message } = result.data;
  const label = TOPIC_LABELS[topic];
  try {
    await deps.send({
      from: deps.from,
      to: deps.to,
      replyTo: email,
      subject: oneLine(`Site contact (${label}): ${name}`),
      text: `Name: ${name}\nEmail: ${email}\nTopic: ${label}\n${FORM_LINE[form]}\n${message}`,
    });
  } catch (error) {
    deps.log(`Contact message not sent: ${error instanceof Error ? error.message : String(error)}`);
    return failure(json, form, 'send_failed');
  }
  return success(json, form);
}

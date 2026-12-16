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

function redirect(location: string): Response {
  return new Response(null, { status: 303, headers: { location } });
}

function success(json: boolean): Response {
  return json ? Response.json({ ok: true }) : redirect('/contact/sent');
}

function failure(json: boolean, error: ContactError, fields?: FieldErrors): Response {
  if (!json) return redirect(`/contact/error?reason=${error}`);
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
 * Answers a contact form post. A script that asks for JSON gets JSON; a plain form post gets a 303 to a result page,
 * so the form works without JavaScript.
 */
export async function handleContact(request: Request, clientIp: string, deps: ContactDeps): Promise<Response> {
  const json = (request.headers.get('accept') ?? '').includes('application/json');

  if (!deps.limiter.hit(clientIp)) return failure(json, 'rate_limited');

  const fields = await readFields(request);
  // The honeypot: a field people never see, so only a bot fills it in. It is told it succeeded.
  if ((fields.website ?? '') !== '') {
    // Logged without the visitor's details: if autofill ever fills it for a person, this line is the only trace.
    deps.log('Contact form: the honeypot was filled, so the message was dropped');
    return success(json);
  }

  const result = validateContact(fields);
  if (!result.ok) return failure(json, 'invalid', result.errors);

  const { name, email, topic, message } = result.data;
  const label = TOPIC_LABELS[topic];
  try {
    await deps.send({
      from: deps.from,
      to: deps.to,
      replyTo: email,
      subject: oneLine(`Site contact (${label}): ${name}`),
      text: `Name: ${name}\nEmail: ${email}\nTopic: ${label}\n\n${message}`,
    });
  } catch (error) {
    deps.log(`Contact message not sent: ${error instanceof Error ? error.message : String(error)}`);
    return failure(json, 'send_failed');
  }
  return success(json);
}

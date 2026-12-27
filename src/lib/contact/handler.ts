import { wordsFor } from '../../data/words';
import type { Locale } from '../locales';
import { contactFormId, contactLocale, resultPages, type ContactFormId } from './forms';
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

/** The line after that, so the reply can be in the form's language; the email itself is in English. */
const LANGUAGE_LINE: Record<Locale, string> = {
  en: '',
  es: 'Language: Spanish\n',
  uk: 'Language: Ukrainian\n',
};

function redirect(location: string): Response {
  return new Response(null, { status: 303, headers: { location } });
}

/** Who is answered: a script that asked for JSON, or a plain post, on the pages of its form and language. */
interface Asker {
  json: boolean;
  pages: ReturnType<typeof resultPages>;
}

function success({ json, pages }: Asker): Response {
  return json ? Response.json({ ok: true }) : redirect(pages.sent);
}

function failure({ json, pages }: Asker, error: ContactError, fields?: FieldErrors): Response {
  if (!json) return redirect(`${pages.error}?reason=${error}`);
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

/**
 * What a visitor writes stays on one line in a header, or a name like "Eve\r\nBcc: …" would add headers, and in the
 * email's first lines, or it would add a "Language:" line of its own. Unicode's own line breaks count too, since a mail
 * client may show them as such: vertical tab, form feed, next line, line separator and paragraph separator.
 */
function oneLine(value: string): string {
  return value.replace(/[\r\n\v\f\u0085\u2028\u2029]/g, ' ');
}

/**
 * Answers a contact form post, in the form's language. A script that asks for JSON gets JSON; a plain form post gets a
 * 303 to a result page of the form that posted, so the form works without JavaScript.
 */
export async function handleContact(request: Request, clientIp: string, deps: ContactDeps): Promise<Response> {
  // Read from the address, not the body, because the rate limit answers before the body is read. Only a form and a
  // language on their fixed lists count, so every page this answers with is one of the forms' own.
  const { searchParams } = new URL(request.url);
  const form = contactFormId(searchParams.get('form'));
  const locale = contactLocale(form, searchParams.get('lang'));
  const asker: Asker = {
    json: (request.headers.get('accept') ?? '').includes('application/json'),
    pages: resultPages(form, locale),
  };

  if (!deps.limiter.hit(clientIp)) return failure(asker, 'rate_limited');

  const fields = await readFields(request);
  // The honeypot: a field people never see, so only a bot fills it in. It is told it succeeded.
  if ((fields.website ?? '') !== '') {
    // Logged without the visitor's details: if autofill ever fills it for a person, this line is the only trace.
    deps.log('Contact form: the honeypot was filled, so the message was dropped');
    return success(asker);
  }

  const result = validateContact(fields, wordsFor(locale).contact.invalid);
  if (!result.ok) return failure(asker, 'invalid', result.errors);

  const { name, email, topic, message } = result.data;
  const label = TOPIC_LABELS[topic];
  try {
    await deps.send({
      from: deps.from,
      to: deps.to,
      replyTo: email,
      subject: oneLine(`Site contact (${label}): ${name}`),
      text:
        `Name: ${oneLine(name)}\nEmail: ${email}\nTopic: ${label}\n` +
        `${FORM_LINE[form]}${LANGUAGE_LINE[locale]}\n${message}`,
    });
  } catch (error) {
    deps.log(`Contact message not sent: ${error instanceof Error ? error.message : String(error)}`);
    return failure(asker, 'send_failed');
  }
  return success(asker);
}

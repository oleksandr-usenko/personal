import { describe, expect, it } from 'vitest';
import { wordsFor } from '../../src/data/words';
import { handleContact, type ContactDeps } from '../../src/lib/contact/handler';
import type { OutgoingEmail } from '../../src/lib/contact/mailgun';

const IP = '203.0.113.7';

const validFields = {
  name: 'Ada Lovelace',
  email: 'ada@example.test',
  topic: 'full-time',
  message: 'We have a senior frontend role for you.',
  website: '',
};

function setup(overrides: Partial<ContactDeps> = {}) {
  const sent: OutgoingEmail[] = [];
  const logs: string[] = [];
  const limiterKeys: string[] = [];
  const deps: ContactDeps = {
    send: async (email) => {
      sent.push(email);
    },
    limiter: {
      hit: (key) => {
        limiterKeys.push(key);
        return true;
      },
    },
    to: 'to@example.test',
    from: 'Site contact <contact@mg.example.test>',
    log: (message) => logs.push(message),
    ...overrides,
  };
  return { deps, sent, logs, limiterKeys };
}

/** A post to the endpoint; `query` is the address's query string, without its "?". */
function post(fields: Record<string, string>, accept?: string, query?: string) {
  return new Request(`https://oleksandr-usenko.com/api/contact${query === undefined ? '' : `?${query}`}`, {
    method: 'POST',
    headers: accept ? { accept } : {},
    body: new URLSearchParams(fields),
  });
}

const JSON_ACCEPT = 'application/json';
const FANTASY = 'form=fantasy';
const ES = 'lang=es';
const es = wordsFor('es');

describe('handleContact', () => {
  it('form post success', async () => {
    const { deps, sent, limiterKeys } = setup();

    const response = await handleContact(post(validFields), IP, deps);

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/contact/sent');
    expect(limiterKeys).toEqual([IP]);
    expect(sent).toEqual([
      {
        from: 'Site contact <contact@mg.example.test>',
        to: 'to@example.test',
        replyTo: 'ada@example.test',
        subject: 'Site contact (Full-time role): Ada Lovelace',
        text: 'Name: Ada Lovelace\nEmail: ada@example.test\nTopic: Full-time role\n\nWe have a senior frontend role for you.',
      },
    ]);
  });

  it('JSON success', async () => {
    const { deps, sent } = setup();

    const response = await handleContact(post(validFields, JSON_ACCEPT), IP, deps);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(sent).toHaveLength(1);
  });

  it('honeypot', async () => {
    const { deps, sent } = setup();

    const response = await handleContact(post({ ...validFields, website: 'https://spam.example.test' }), IP, deps);

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/contact/sent');
    expect(sent).toHaveLength(0);
  });

  it('logs a honeypot hit, without the visitor’s details', async () => {
    // A person whose autofill filled the field is told it was sent: the log is the only trace of that message.
    const { deps, logs } = setup();

    await handleContact(post({ ...validFields, website: 'https://spam.example.test' }), IP, deps);

    expect(logs).toEqual(['Contact form: the honeypot was filled, so the message was dropped']);
  });

  it('invalid', async () => {
    const { deps, sent } = setup();

    const json = await handleContact(post({ ...validFields, email: 'nope' }, JSON_ACCEPT), IP, deps);
    expect(json.status).toBe(422);
    expect(await json.json()).toEqual({
      ok: false,
      error: 'invalid',
      fields: { email: 'Enter an email address I can reply to.' },
    });

    const form = await handleContact(post({ ...validFields, email: 'nope' }), IP, deps);
    expect(form.status).toBe(303);
    expect(form.headers.get('location')).toBe('/contact/error?reason=invalid');
    expect(sent).toHaveLength(0);
  });

  it('treats a body that is not form data as invalid', async () => {
    const { deps, sent } = setup();
    const request = new Request('https://oleksandr-usenko.com/api/contact', {
      method: 'POST',
      headers: { accept: JSON_ACCEPT, 'content-type': 'application/json' },
      body: JSON.stringify(validFields),
    });

    const response = await handleContact(request, IP, deps);

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ ok: false, error: 'invalid' });
    expect(sent).toHaveLength(0);
  });

  it('rate limited', async () => {
    const { deps, sent } = setup({ limiter: { hit: () => false } });

    const json = await handleContact(post(validFields, JSON_ACCEPT), IP, deps);
    expect(json.status).toBe(429);
    expect(await json.json()).toEqual({ ok: false, error: 'rate_limited' });

    const form = await handleContact(post(validFields), IP, deps);
    expect(form.status).toBe(303);
    expect(form.headers.get('location')).toBe('/contact/error?reason=rate_limited');
    expect(sent).toHaveLength(0);
  });

  it('send throws', async () => {
    const { deps, logs } = setup({
      send: async () => {
        throw new Error('Mailgun refused the email: HTTP 401 Forbidden');
      },
    });

    const response = await handleContact(post(validFields, JSON_ACCEPT), IP, deps);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ ok: false, error: 'send_failed' });
    expect(logs).toHaveLength(1);
    expect(logs[0]).toContain('Mailgun refused the email: HTTP 401');
  });

  it('strips line breaks from the subject', async () => {
    const { deps, sent } = setup();

    await handleContact(post({ ...validFields, name: 'Eve\r\nBcc: x@example.test' }), IP, deps);

    expect(sent).toHaveLength(1);
    expect(sent[0]!.subject).not.toMatch(/[\r\n]/);
    expect(sent[0]!.subject).toBe('Site contact (Full-time role): Eve  Bcc: x@example.test');
  });

  // Characters a mail client may break a line at, though a JavaScript string's "\n" they are not.
  it.each([
    ['U+0085', '\u0085'],
    ['U+2028', '\u2028'],
    ['U+000B', '\u000B'],
    ['U+000C', '\u000C'],
    ['U+2029', '\u2029'],
  ])('counts %s as a line break, in the subject and in the name', async (_, lineBreak) => {
    const { deps, sent } = setup();

    await handleContact(post({ ...validFields, name: `Eve${lineBreak}Language: Spanish` }), IP, deps);

    expect(sent[0]!.subject).toBe('Site contact (Full-time role): Eve Language: Spanish');
    expect(sent[0]!.text.split('\n')[0]).toBe('Name: Eve Language: Spanish');
  });

  it("keeps the name on its own line of the email, so that it can't write another", async () => {
    const { deps, sent } = setup();

    await handleContact(post({ ...validFields, name: 'Eve\r\nLanguage: Spanish\nForm: Fantasy sheet' }), IP, deps);

    const [facts] = sent[0]!.text.split('\n\n');
    expect(facts!.split('\n')).toEqual([
      'Name: Eve  Language: Spanish Form: Fantasy sheet',
      'Email: ada@example.test',
      'Topic: Full-time role',
    ]);
  });

  it('sends a fantasy post to the fantasy pages', async () => {
    const { deps, sent } = setup();

    const ok = await handleContact(post(validFields, undefined, FANTASY), IP, deps);
    expect(ok.status).toBe(303);
    expect(ok.headers.get('location')).toBe('/fantasy/sent');
    expect(sent).toHaveLength(1);

    const invalid = await handleContact(post({ ...validFields, email: 'nope' }, undefined, FANTASY), IP, deps);
    expect(invalid.status).toBe(303);
    expect(invalid.headers.get('location')).toBe('/fantasy/error?reason=invalid');

    const failing = setup({
      send: async () => {
        throw new Error('Mailgun refused the email: HTTP 401 Forbidden');
      },
    });
    const notSent = await handleContact(post(validFields, undefined, FANTASY), IP, failing.deps);
    expect(notSent.status).toBe(303);
    expect(notSent.headers.get('location')).toBe('/fantasy/error?reason=send_failed');
  });

  it("answers the rate limit on the fantasy form's page", async () => {
    const { deps, sent } = setup({ limiter: { hit: () => false } });

    const response = await handleContact(post(validFields, undefined, FANTASY), IP, deps);

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/fantasy/error?reason=rate_limited');
    expect(sent).toHaveLength(0);
  });

  it('tells a bot on the fantasy form it succeeded, on the fantasy page', async () => {
    const { deps, sent, logs } = setup();

    const response = await handleContact(
      post({ ...validFields, website: 'https://spam.example.test' }, undefined, FANTASY),
      IP,
      deps,
    );

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/fantasy/sent');
    expect(sent).toHaveLength(0);
    expect(logs).toEqual(['Contact form: the honeypot was filled, so the message was dropped']);
  });

  it('never redirects to an address from the request', async () => {
    // Only a name on the fixed list picks a form; anything else, an address or a path included, is the site's.
    const forms = ['https://evil.example', '//evil.example', '/fantasy/sent', '__proto__', 'constructor', 'FANTASY', ''];
    for (const form of forms) {
      const query = new URLSearchParams({ form }).toString();

      const sent = await handleContact(post(validFields, undefined, query), IP, setup().deps);
      expect(sent.headers.get('location'), form).toBe('/contact/sent');

      const limited = setup({ limiter: { hit: () => false } });
      const refused = await handleContact(post(validFields, undefined, query), IP, limited.deps);
      expect(refused.headers.get('location'), form).toBe('/contact/error?reason=rate_limited');
    }
  });

  it('takes the first form parameter', async () => {
    const { deps } = setup();

    const response = await handleContact(post(validFields, undefined, 'form=fantasy&form=site'), IP, deps);

    expect(response.headers.get('location')).toBe('/fantasy/sent');
  });

  it('answers a script the same for both forms', async () => {
    const { deps } = setup();

    const ok = await handleContact(post(validFields, JSON_ACCEPT, FANTASY), IP, deps);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ ok: true });
    expect(ok.headers.get('location')).toBeNull();

    const limited = setup({ limiter: { hit: () => false } });
    const refused = await handleContact(post(validFields, JSON_ACCEPT, FANTASY), IP, limited.deps);
    expect(refused.status).toBe(429);
    expect(await refused.json()).toEqual({ ok: false, error: 'rate_limited' });
  });

  it('marks a fantasy message in the email', async () => {
    const { deps, sent } = setup();

    await handleContact(post(validFields, undefined, FANTASY), IP, deps);

    expect(sent).toHaveLength(1);
    expect(sent[0]!.text).toBe(
      'Name: Ada Lovelace\nEmail: ada@example.test\nTopic: Full-time role\nForm: Fantasy sheet\n\nWe have a senior frontend role for you.',
    );
  });

  it('answers a Spanish form on the Spanish pages', async () => {
    const sent = await handleContact(post(validFields, undefined, ES), IP, setup().deps);
    expect(sent.status).toBe(303);
    expect(sent.headers.get('location')).toBe('/es/contact/sent');

    const invalid = await handleContact(post({ ...validFields, email: 'x' }, undefined, ES), IP, setup().deps);
    expect(invalid.headers.get('location')).toBe('/es/contact/error?reason=invalid');

    const limited = setup({ limiter: { hit: () => false } });
    const refused = await handleContact(post(validFields, undefined, ES), IP, limited.deps);
    expect(refused.headers.get('location')).toBe('/es/contact/error?reason=rate_limited');

    const bot = await handleContact(post({ ...validFields, website: 'x' }, undefined, ES), IP, setup().deps);
    expect(bot.headers.get('location')).toBe('/es/contact/sent');
  });

  it("tells a script what was wrong in the form's language", async () => {
    const response = await handleContact(
      post({ ...validFields, name: '', message: 'short' }, JSON_ACCEPT, ES),
      IP,
      setup().deps,
    );

    expect(await response.json()).toEqual({
      ok: false,
      error: 'invalid',
      fields: { name: es.contact.invalid.name, message: es.contact.invalid.messageShort },
    });
  });

  it('adds the language to the email, and nothing for English', async () => {
    const { deps, sent } = setup();

    await handleContact(post(validFields, undefined, ES), IP, deps);
    // The rest of the email is English whatever the form's language: it is Oleksandr's.
    expect(sent[0]!.subject).toBe('Site contact (Full-time role): Ada Lovelace');
    expect(sent[0]!.text).toBe(
      'Name: Ada Lovelace\nEmail: ada@example.test\nTopic: Full-time role\nLanguage: Spanish\n\nWe have a senior frontend role for you.',
    );

    await handleContact(post(validFields, undefined, 'lang=en'), IP, deps);
    expect(sent[1]!.text).not.toContain('Language:');
  });

  it('reads a language off the list as English, and never redirects to it', async () => {
    const queries = [
      'lang=ES',
      'lang=uk',
      'lang=toString',
      'lang=__proto__',
      'lang=en&lang=es',
      'lang=%2F%2Fexample.com',
      'lang=',
    ];
    for (const query of queries) {
      const { deps, sent } = setup();
      const response = await handleContact(post(validFields, undefined, query), IP, deps);
      expect(response.headers.get('location'), query).toBe('/contact/sent');
      expect(sent[0]!.text, query).not.toContain('Language:');
    }
  });

  it('keeps the fantasy form in English whatever language it names', async () => {
    const { deps, sent } = setup();

    const response = await handleContact(post(validFields, undefined, 'form=fantasy&lang=es'), IP, deps);

    expect(response.headers.get('location')).toBe('/fantasy/sent');
    expect(sent[0]!.text).toContain('Form: Fantasy sheet\n');
    expect(sent[0]!.text).not.toContain('Language:');
  });
});

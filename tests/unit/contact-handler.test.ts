import { describe, expect, it } from 'vitest';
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

function post(fields: Record<string, string>, accept?: string) {
  return new Request('https://oleksandr-usenko.com/api/contact', {
    method: 'POST',
    headers: accept ? { accept } : {},
    body: new URLSearchParams(fields),
  });
}

const JSON_ACCEPT = 'application/json';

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
});

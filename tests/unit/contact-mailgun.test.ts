import { describe, expect, it } from 'vitest';
import { sendViaMailgun, type MailgunSettings, type OutgoingEmail } from '../../src/lib/contact/mailgun';

const settings: MailgunSettings = { apiKey: 'key-123', domain: 'mg.example.test', region: 'eu' };

const email: OutgoingEmail = {
  from: 'Site contact <contact@mg.example.test>',
  to: 'to@example.test',
  replyTo: 'ada@example.test',
  subject: 'Site contact (Full-time role): Ada Lovelace',
  text: 'Name: Ada Lovelace\n\nHello',
};

function recordingFetch(response: () => Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return response();
  }) as typeof fetch;
  return { calls, fetchFn };
}

describe('sendViaMailgun', () => {
  it('posts the email to the EU endpoint with basic auth', async () => {
    const { calls, fetchFn } = recordingFetch(() => new Response('{"id":"<1@mg>"}', { status: 200 }));

    await sendViaMailgun(email, settings, fetchFn);

    expect(calls).toHaveLength(1);
    const { url, init } = calls[0]!;
    expect(url).toBe('https://api.eu.mailgun.net/v3/mg.example.test/messages');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe(
      `Basic ${Buffer.from('api:key-123').toString('base64')}`,
    );
    expect(init.signal).toBeInstanceOf(AbortSignal);

    const body = new URLSearchParams(init.body as URLSearchParams);
    expect(Object.fromEntries(body)).toEqual({
      from: email.from,
      to: email.to,
      subject: email.subject,
      text: email.text,
      'h:Reply-To': 'ada@example.test',
      'o:tracking': 'no',
    });
  });

  it('uses the US host for the us region', async () => {
    const { calls, fetchFn } = recordingFetch(() => new Response('{}', { status: 200 }));
    await sendViaMailgun(email, { ...settings, region: 'us' }, fetchFn);
    expect(calls[0]!.url).toBe('https://api.mailgun.net/v3/mg.example.test/messages');
  });

  it('rejects when Mailgun refuses', async () => {
    const { fetchFn } = recordingFetch(() => new Response('Forbidden', { status: 401 }));
    await expect(sendViaMailgun(email, settings, fetchFn)).rejects.toThrow(/^Mailgun refused the email: HTTP 401/);
  });

  it('keeps only the first 300 characters of the refusal', async () => {
    const { fetchFn } = recordingFetch(() => new Response('x'.repeat(1000), { status: 400 }));
    await expect(sendViaMailgun(email, settings, fetchFn)).rejects.toThrow(
      `Mailgun refused the email: HTTP 400 ${'x'.repeat(300)}`,
    );
  });

  it('rejects when Mailgun never answers', async () => {
    const fetchFn = (() => new Promise<Response>(() => {})) as typeof fetch;
    await expect(sendViaMailgun(email, settings, fetchFn, 50)).rejects.toThrow();
  });
});

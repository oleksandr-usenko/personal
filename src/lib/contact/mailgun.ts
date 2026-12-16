export interface MailgunSettings {
  apiKey: string;
  domain: string;
  region: 'eu' | 'us';
}

export interface OutgoingEmail {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  text: string;
}

/**
 * Sends one plain-text email through Mailgun's HTTP API, the same way Lessonberg's mailer does. Throws when Mailgun
 * refuses it or doesn't answer within `timeoutMs`, so the caller can tell the visitor instead of leaving them waiting.
 */
export async function sendViaMailgun(
  email: OutgoingEmail,
  settings: MailgunSettings,
  fetchFn: typeof fetch = fetch,
  timeoutMs = 10_000,
): Promise<void> {
  const host = settings.region === 'eu' ? 'https://api.eu.mailgun.net' : 'https://api.mailgun.net';
  const authorization = `Basic ${Buffer.from(`api:${settings.apiKey}`).toString('base64')}`;
  const body = new URLSearchParams({
    from: email.from,
    to: email.to,
    subject: email.subject,
    text: email.text,
    // A header Mailgun passes on as written, so "Reply" goes to the visitor.
    'h:Reply-To': email.replyTo,
    'o:tracking': 'no',
  });

  const signal = AbortSignal.timeout(timeoutMs);
  // fetch honours the signal, but the race also covers a fetch that ignores it.
  const timedOut = new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () => reject(new Error(`Mailgun did not answer within ${timeoutMs} ms`)), {
      once: true,
    });
  });

  const response = await Promise.race([
    fetchFn(`${host}/v3/${settings.domain}/messages`, {
      method: 'POST',
      headers: { authorization },
      body,
      signal,
    }),
    timedOut,
  ]);
  // Mailgun explains a refusal in the body and never echoes the key. Reading it also frees the connection.
  const detail = (await response.text()).slice(0, 300);
  if (!response.ok) throw new Error(`Mailgun refused the email: HTTP ${response.status} ${detail}`);
}

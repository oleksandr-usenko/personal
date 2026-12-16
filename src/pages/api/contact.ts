import type { APIContext, APIRoute } from 'astro';
import {
  CONTACT_DRY_RUN,
  CONTACT_FROM_EMAIL,
  CONTACT_RATE_LIMIT,
  CONTACT_TO_EMAIL,
  MAILGUN_API_KEY,
  MAILGUN_DOMAIN,
  MAILGUN_REGION,
} from 'astro:env/server';
import { handleContact } from '../../lib/contact/handler';
import { sendViaMailgun, type OutgoingEmail } from '../../lib/contact/mailgun';
import { createRateLimiter } from '../../lib/contact/rate-limit';

export const prerender = false;

// Best-effort only: on Vercel every function instance keeps its own memory, so a sender who reaches several
// instances gets this limit once per instance, and a cold start resets it. The honeypot is the main spam defence.
const limiter = createRateLimiter({ limit: CONTACT_RATE_LIMIT, windowMs: 600_000 });

const send = CONTACT_DRY_RUN
  ? async (): Promise<void> => {
      console.log('Dry run: contact message not sent');
    }
  : (email: OutgoingEmail): Promise<void> =>
      sendViaMailgun(email, { apiKey: MAILGUN_API_KEY, domain: MAILGUN_DOMAIN, region: MAILGUN_REGION });

function clientIp(context: APIContext): string {
  try {
    // A getter that throws when the runtime can't tell the address, so it is read here and not destructured.
    if (context.clientAddress) return context.clientAddress;
  } catch {
    // Fall through to the proxy header.
  }
  return context.request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

export const POST = (async (context) =>
  handleContact(context.request, clientIp(context), {
    send,
    limiter,
    to: CONTACT_TO_EMAIL,
    from: CONTACT_FROM_EMAIL,
    log: (message) => console.error(message),
  })) satisfies APIRoute;

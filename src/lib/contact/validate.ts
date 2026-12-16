import { z } from 'astro/zod';

export type ContactTopic = 'full-time' | 'b2b-contract' | 'other';

export interface ContactMessage {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
}

export type FieldErrors = Partial<Record<keyof ContactMessage, string>>;

export const TOPIC_LABELS: Record<ContactTopic, string> = {
  'full-time': 'Full-time role',
  'b2b-contract': 'B2B contract',
  other: 'Something else',
};

const emailSchema = z.email();

/** Counts code points, so an emoji or a Cyrillic letter is one character, as a person would count it. */
function length(value: string): number {
  return [...value].length;
}

function isTopic(value: string): value is ContactTopic {
  return Object.hasOwn(TOPIC_LABELS, value);
}

export function validateContact(
  fields: Record<string, string>,
): { ok: true; data: ContactMessage } | { ok: false; errors: FieldErrors } {
  const name = (fields.name ?? '').trim();
  const email = (fields.email ?? '').trim();
  const topic = (fields.topic ?? '').trim();
  const message = (fields.message ?? '').trim();

  const errors: FieldErrors = {};
  if (length(name) < 1 || length(name) > 100) errors.name = 'Enter your name.';
  if (length(email) > 254 || !emailSchema.safeParse(email).success) {
    errors.email = 'Enter an email address I can reply to.';
  }
  if (!isTopic(topic)) errors.topic = 'Choose what this is about.';
  if (length(message) < 10) {
    errors.message = 'Write a few words about what you need (at least 10 characters).';
  } else if (length(message) > 5000) {
    errors.message = 'Keep the message under 5,000 characters, or email me directly.';
  }

  if (!isTopic(topic) || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { name, email, topic, message } };
}

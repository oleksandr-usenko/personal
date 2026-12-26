import { z } from 'astro/zod';
import type { PageWords } from '../../data/words';

export type ContactTopic = 'full-time' | 'b2b-contract' | 'other';

export interface ContactMessage {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
}

export type FieldErrors = Partial<Record<keyof ContactMessage, string>>;

/** The email's words for the topics, in English whatever the form's language. */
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

/** Checks the fields of a post. What is wrong with each comes in `messages`, the words of the form's language. */
export function validateContact(
  fields: Record<string, string>,
  messages: PageWords['contact']['invalid'],
): { ok: true; data: ContactMessage } | { ok: false; errors: FieldErrors } {
  const name = (fields.name ?? '').trim();
  const email = (fields.email ?? '').trim();
  const topic = (fields.topic ?? '').trim();
  const message = (fields.message ?? '').trim();

  const errors: FieldErrors = {};
  if (length(name) < 1 || length(name) > 100) errors.name = messages.name;
  if (length(email) > 254 || !emailSchema.safeParse(email).success) {
    errors.email = messages.email;
  }
  if (!isTopic(topic)) errors.topic = messages.topic;
  if (length(message) < 10) {
    errors.message = messages.messageShort;
  } else if (length(message) > 5000) {
    errors.message = messages.messageLong;
  }

  if (!isTopic(topic) || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { name, email, topic, message } };
}

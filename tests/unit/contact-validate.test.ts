import { describe, expect, it } from 'vitest';
import { wordsFor } from '../../src/data/words';
import { TOPIC_LABELS, validateContact } from '../../src/lib/contact/validate';

const messages = wordsFor('en').contact.invalid;

const valid = {
  name: '  Ada Lovelace ',
  email: ' ada@example.test ',
  topic: 'full-time',
  message: '  We have a senior frontend role for you.  ',
};

describe('validateContact', () => {
  it('returns trimmed data for valid input', () => {
    expect(validateContact(valid, messages)).toEqual({
      ok: true,
      data: {
        name: 'Ada Lovelace',
        email: 'ada@example.test',
        topic: 'full-time',
        message: 'We have a senior frontend role for you.',
      },
    });
  });

  it('labels every topic', () => {
    expect(TOPIC_LABELS).toEqual({
      'full-time': 'Full-time role',
      'b2b-contract': 'B2B contract',
      other: 'Something else',
    });
  });

  const longEmail = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(57)}.test`;

  it.each([
    ['an empty name', { name: '   ' }, { name: 'Enter your name.' }],
    ['a name over 100 characters', { name: 'x'.repeat(101) }, { name: 'Enter your name.' }],
    ['an invalid email', { email: 'not-an-email' }, { email: 'Enter an email address I can reply to.' }],
    ['an email over 254 characters', { email: longEmail }, { email: 'Enter an email address I can reply to.' }],
    ['an unknown topic', { topic: 'freelance' }, { topic: 'Choose what this is about.' }],
    [
      'a message under 10 characters',
      { message: ' too short ' },
      { message: 'Write a few words about what you need (at least 10 characters).' },
    ],
    [
      'a message over 5000 characters',
      { message: 'x'.repeat(5001) },
      { message: 'Keep the message under 5,000 characters, or email me directly.' },
    ],
  ])('rejects %s with its exact error', (_case, override, errors) => {
    expect(longEmail.length).toBeGreaterThan(254);
    expect(validateContact({ ...valid, ...override }, messages)).toEqual({ ok: false, errors });
  });

  it('speaks the language it is given', () => {
    const { name, email, topic, messageShort, messageLong } = wordsFor('es').contact.invalid;
    expect(validateContact({}, wordsFor('es').contact.invalid)).toEqual({
      ok: false,
      errors: { name, email, topic, message: messageShort },
    });
    expect(validateContact({ ...valid, message: 'x'.repeat(5001) }, wordsFor('es').contact.invalid)).toEqual({
      ok: false,
      errors: { message: messageLong },
    });
  });

  it('reports every missing field', () => {
    expect(validateContact({}, messages)).toEqual({
      ok: false,
      errors: {
        name: 'Enter your name.',
        email: 'Enter an email address I can reply to.',
        topic: 'Choose what this is about.',
        message: 'Write a few words about what you need (at least 10 characters).',
      },
    });
  });

  it('accepts Cyrillic names and emoji', () => {
    const cyrillic = { ...valid, name: 'Олександр', message: "Привіт 👋 let's talk about a role" };
    const result = validateContact(cyrillic, messages);
    expect(result).toMatchObject({ ok: true, data: { name: 'Олександр', message: "Привіт 👋 let's talk about a role" } });

    expect(validateContact({ ...valid, message: '👋'.repeat(5000) }, messages).ok).toBe(true);
    expect(validateContact({ ...valid, message: '👋'.repeat(5001) }, messages)).toEqual({
      ok: false,
      errors: { message: 'Keep the message under 5,000 characters, or email me directly.' },
    });
  });
});

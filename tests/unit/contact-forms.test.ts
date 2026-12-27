import { describe, expect, it } from 'vitest';
import { wordsFor } from '../../src/data/words';
import {
  contactAction,
  contactFormId,
  contactLocale,
  notSentTitle,
  resultPages,
  sentMessage,
  sentTitle,
  statusWords,
} from '../../src/lib/contact/forms';
import { contactErrorMessage } from '../../src/lib/contact/messages';

const en = wordsFor('en');
const es = wordsFor('es');
const uk = wordsFor('uk');

describe('contactFormId', () => {
  it('knows the two forms', () => {
    expect(contactFormId('fantasy')).toBe('fantasy');
    expect(contactFormId('site')).toBe('site');
  });

  it("reads anything else as the site's form", () => {
    // An own key only: an object's inherited names ("toString", "__proto__") are no form.
    for (const value of [
      null,
      undefined,
      '',
      'FANTASY',
      'toString',
      '__proto__',
      'constructor',
      'hasOwnProperty',
      '/fantasy/sent',
    ]) {
      expect(contactFormId(value), String(value)).toBe('site');
    }
  });
});

describe('the language of a form', () => {
  it('knows a language only from its list, and keeps the fantasy form in English', () => {
    expect(contactLocale('site', 'es')).toBe('es');
    expect(contactLocale('site', 'uk')).toBe('uk');
    for (const value of [
      null,
      undefined,
      '',
      'ES',
      'Es',
      'es ',
      '/es',
      'UA',
      'de',
      'ru',
      'toString',
      '__proto__',
      '//example.com',
    ]) {
      expect(contactLocale('site', value), String(value)).toBe('en');
    }
    for (const locale of ['es', 'uk']) expect(contactLocale('fantasy', locale), locale).toBe('en');
  });

  it("answers on the form's own pages, in its language", () => {
    expect(resultPages('site', 'en')).toEqual({ sent: '/contact/sent', error: '/contact/error' });
    expect(resultPages('site', 'es')).toEqual({ sent: '/es/contact/sent', error: '/es/contact/error' });
    expect(resultPages('site', 'uk')).toEqual({ sent: '/uk/contact/sent', error: '/uk/contact/error' });
    expect(resultPages('fantasy', 'en')).toEqual({ sent: '/fantasy/sent', error: '/fantasy/error' });
  });

  it('names the language in the address the form posts to', () => {
    expect(contactAction('site', 'en')).toBe('/api/contact');
    expect(contactAction('site', 'es')).toBe('/api/contact?lang=es');
    expect(contactAction('site', 'uk')).toBe('/api/contact?lang=uk');
    expect(contactAction('fantasy', 'en')).toBe('/api/contact?form=fantasy');
  });

  it('words success for each form and language', () => {
    expect(sentMessage('site', 'en')).toBe("Message sent. I'll reply within a day or two.");
    expect(sentMessage('fantasy', 'en')).toBe("Invite sent. I'll reply within a day or two.");
    for (const [locale, { contact }] of [['es', es], ['uk', uk]] as const) {
      expect(sentMessage('site', locale), locale).toBe(`${contact.sentTitle} ${contact.sentDetail}`);
    }
  });

  it('titles the result pages for each form and language', () => {
    expect(sentTitle('site', 'en')).toBe('Message sent.');
    expect(sentTitle('site', 'es')).toBe(es.contact.sentTitle);
    expect(sentTitle('site', 'uk')).toBe(uk.contact.sentTitle);
    expect(sentTitle('fantasy', 'en')).toBe('Invite sent.');
    expect(notSentTitle('site', 'en')).toBe('Message not sent.');
    expect(notSentTitle('site', 'es')).toBe(es.contact.notSentTitle);
    expect(notSentTitle('site', 'uk')).toBe(uk.contact.notSentTitle);
    expect(notSentTitle('fantasy', 'en')).toBe('Invite not sent.');
  });

  it("hands the browser's script its five lines, in the form's language", () => {
    expect(statusWords('fantasy', 'en')).toEqual({
      'data-sent-message': "Invite sent. I'll reply within a day or two.",
      'data-sending': 'Sending…',
      'data-error-generic': "Something went wrong and your message wasn't sent. Please email me directly.",
      'data-error-rate-limited':
        'Too many messages from your connection in a short time. Wait ten minutes, or email me directly.',
      'data-error-send-failed': "The mail service didn't accept your message. Please email me directly.",
    });
    expect(statusWords('site', 'en')).toEqual({
      ...statusWords('fantasy', 'en'),
      'data-sent-message': "Message sent. I'll reply within a day or two.",
    });
    for (const [locale, { contact }] of [['es', es], ['uk', uk]] as const) {
      expect(statusWords('site', locale), locale).toEqual({
        'data-sent-message': sentMessage('site', locale),
        'data-sending': contact.sending,
        'data-error-generic': contact.errors.generic,
        'data-error-rate-limited': contact.errors.rate_limited,
        'data-error-send-failed': contact.errors.send_failed,
      });
    }
  });
});

describe('contactErrorMessage', () => {
  it('words each reason the endpoint gives, in the language of the page', () => {
    for (const reason of ['rate_limited', 'send_failed', 'invalid'] as const) {
      expect(contactErrorMessage(reason, 'en'), reason).toBe(en.contact.errors[reason]);
      expect(contactErrorMessage(reason, 'es'), reason).toBe(es.contact.errors[reason]);
      expect(contactErrorMessage(reason, 'uk'), reason).toBe(uk.contact.errors[reason]);
    }
  });

  it('gives any other reason the generic line: it comes from the address, so it may be anything', () => {
    for (const reason of [null, undefined, '', 'nonsense', 'generic', 'INVALID', 'toString', '__proto__', 'constructor']) {
      expect(contactErrorMessage(reason, 'en'), String(reason)).toBe(en.contact.errors.generic);
      expect(contactErrorMessage(reason, 'es'), String(reason)).toBe(es.contact.errors.generic);
      expect(contactErrorMessage(reason, 'uk'), String(reason)).toBe(uk.contact.errors.generic);
    }
  });
});

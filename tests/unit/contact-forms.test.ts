import { describe, expect, it } from 'vitest';
import { contactFormId, sentMessage } from '../../src/lib/contact/forms';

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

describe('sentMessage', () => {
  it('words success for each form', () => {
    expect(sentMessage('site')).toBe("Message sent. I'll reply within a day or two.");
    expect(sentMessage('fantasy')).toBe("Invite sent. I'll reply within a day or two.");
  });
});

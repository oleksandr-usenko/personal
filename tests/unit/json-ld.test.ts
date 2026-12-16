import { describe, expect, it } from 'vitest';
import { personJsonLd } from '../../src/lib/site';
import { cv } from '../../src/data/cv';

describe('personJsonLd', () => {
  const ld = personJsonLd(cv) as Record<string, unknown>;

  it('describes the person', () => {
    expect(ld['@context']).toBe('https://schema.org');
    expect(ld['@type']).toBe('Person');
    expect(ld.name).toBe('Oleksandr Usenko');
    expect(ld.jobTitle).toBe('Senior Frontend Engineer');
    expect(ld.url).toBe('https://oleksandr-usenko.com');
    expect(ld.address).toEqual({ '@type': 'PostalAddress', addressLocality: 'Valencia', addressCountry: 'ES' });
    expect(ld.sameAs).toEqual(
      expect.arrayContaining(['https://linkedin.com/in/oleksandr-usenko', 'https://github.com/oleksandr-usenko']),
    );
    expect(ld.knowsLanguage).toEqual(['en', 'es', 'uk', 'ru']);
  });

  it('never exposes contact details', () => {
    expect(ld).not.toHaveProperty('email');
    expect(ld).not.toHaveProperty('telephone');
  });
});

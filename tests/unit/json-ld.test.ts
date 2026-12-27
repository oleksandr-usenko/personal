import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { personJsonLd } from '../../src/lib/site';
import { cv } from '../../src/data/cv';
import { homeCvFor } from '../../src/data/cv-text';
import { LOCALES } from '../../src/lib/locales';

describe('personJsonLd', () => {
  const ld = personJsonLd(homeCvFor('en'), cv) as Record<string, unknown>;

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

  it('names the role and the skills in the language of the page, and the spoken languages as codes', () => {
    const local = homeCvFor('es');
    const spanish = personJsonLd(local, cv) as Record<string, unknown>;
    // Everything else is the same fact in both languages.
    expect(spanish).toEqual({
      ...ld,
      jobTitle: local.identity.role,
      knowsAbout: local.skillTags.filter((tag) => tag.tier !== 'working').map((tag) => tag.name),
    });
    expect(spanish.knowsAbout).not.toContain('Performance');
    expect(spanish.knowsLanguage).toEqual(['en', 'es', 'uk', 'ru']);
  });

  // Search engines know Oleksandr by the name in the data; a page that spells it otherwise says so beside it.
  it('keeps the name, and adds the one a page writes in letters of its own', () => {
    expect(personJsonLd(homeCvFor('es'), cv)).not.toHaveProperty('alternateName');
    const local = { ...homeCvFor('en'), identity: { ...homeCvFor('en').identity, name: 'Имя' } };
    expect(personJsonLd(local, cv)).toMatchObject({ name: cv.identity.name, alternateName: 'Имя' });
  });

  it.each(LOCALES)('never exposes contact details, in "%s"', (locale) => {
    const person = personJsonLd(homeCvFor(locale), cv);
    expect(person).not.toHaveProperty('email');
    expect(person).not.toHaveProperty('telephone');
  });
});

describe('the module astro.config.ts takes the address from', () => {
  it('imports types only, so the config never loads the data', () => {
    const source = readFileSync(new URL('../../src/lib/site.ts', import.meta.url), 'utf8');
    const imports = source.split('\n').filter((line) => /^import\b|\bimport\(/.test(line));
    expect(imports.length).toBeGreaterThan(0);
    for (const line of imports) expect(line).toMatch(/^import type /);
  });
});

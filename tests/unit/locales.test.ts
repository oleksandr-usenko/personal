import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, HOME_PATHS, isLocale, LOCALE_INFO, LOCALES, sectionHref } from '../../src/lib/locales';

describe('the languages', () => {
  it('lists English first, with the addresses the site has today', () => {
    expect(LOCALES[0]).toBe('en');
    expect(DEFAULT_LOCALE).toBe('en');
    expect(HOME_PATHS[0]).toBe('/');
    expect(LOCALE_INFO.en).toEqual({
      code: 'EN',
      lang: 'en',
      ogLocale: 'en_US',
      home: '/',
      cv: '/cv',
      ownCv: true,
      pdf: '/oleksandr-usenko-cv.pdf',
      pdfName: 'Oleksandr_Usenko_CV.pdf',
      ogPage: '/og/home',
      ogImage: '/og/home.png',
      contactSent: '/contact/sent',
      contactError: '/contact/error',
    });
  });

  it('gives every language its own addresses, without a trailing slash', () => {
    expect(Object.keys(LOCALE_INFO)).toEqual([...LOCALES]);
    expect(new Set(HOME_PATHS).size).toBe(LOCALES.length);
    for (const info of Object.values(LOCALE_INFO)) {
      for (const path of [info.home, info.cv, info.pdf, info.ogPage, info.ogImage, info.contactSent, info.contactError]) {
        expect(path).toMatch(/^\/(?:.*[^/])?$/);
      }
      expect(info.code).toMatch(/^[A-Z]{2}$/);
    }
  });

  it('knows a language only by an own name on the list', () => {
    for (const value of ['EN', 'toString', '__proto__', '', null, undefined, 'uk', 'ru']) expect(isLocale(value)).toBe(false);
    expect(isLocale('en')).toBe(true);
  });

  it('links to a section of a home page', () => expect(sectionHref('en', 'contact')).toBe('/#contact'));
});

import { describe, expect, it } from 'vitest';
import {
  alternates,
  CV_LOCALES,
  cvLink,
  DEFAULT_LOCALE,
  HOME_PATHS,
  isLocale,
  LOCALE_INFO,
  LOCALES,
  ownsCv,
  sectionHref,
} from '../../src/lib/locales';

describe('the languages', () => {
  it('lists English first, with the addresses it had before there were others', () => {
    expect(LOCALES).toEqual(['en', 'es']);
    expect(DEFAULT_LOCALE).toBe('en');
    expect(HOME_PATHS).toEqual(['/', '/es']);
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

  it('gives Spanish a CV of its own, and its addresses under /es', () => {
    expect(LOCALE_INFO.es).toEqual({
      code: 'ES',
      lang: 'es',
      ogLocale: 'es_ES',
      home: '/es',
      cv: '/es/cv',
      ownCv: true,
      pdf: '/oleksandr-usenko-cv-es.pdf',
      pdfName: 'Oleksandr_Usenko_CV_ES.pdf',
      ogPage: '/og/home-es',
      ogImage: '/og/home-es.png',
      contactSent: '/es/contact/sent',
      contactError: '/es/contact/error',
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

  it('knows which languages have a CV page of their own', () => {
    expect(CV_LOCALES).toEqual(['en', 'es']);
    for (const locale of LOCALES) expect(ownsCv(locale), locale).toBe(LOCALE_INFO[locale].ownCv);
  });

  // For a language without a CV `cvLink` gives the English one, whatever the entry says.
  it("repeats the English CV's addresses in the entry of a language that has none", () => {
    for (const locale of LOCALES) {
      const { cv, pdf, pdfName } = LOCALE_INFO[locale];
      expect({ href: cv, pdf, pdfName }, locale).toEqual({ ...cvLink(locale), hreflang: undefined });
    }
  });

  it('knows a language only by an own name on the list', () => {
    for (const value of ['EN', 'ES', 'toString', '__proto__', '', null, undefined, 'uk', 'ru']) {
      expect(isLocale(value)).toBe(false);
    }
    for (const value of LOCALES) expect(isLocale(value)).toBe(true);
  });

  it('names every language a page exists in, and English for any other', () => {
    expect(alternates('home')).toEqual([
      { hreflang: 'en', path: '/' },
      { hreflang: 'es', path: '/es' },
      { hreflang: 'x-default', path: '/' },
    ]);
    expect(alternates('cv')).toEqual([
      { hreflang: 'en', path: '/cv' },
      { hreflang: 'es', path: '/es/cv' },
      { hreflang: 'x-default', path: '/cv' },
    ]);
  });

  it('links to a section of a home page', () => {
    expect(sectionHref('en', 'contact')).toBe('/#contact');
    expect(sectionHref('es', 'contact')).toBe('/es#contact');
  });
});

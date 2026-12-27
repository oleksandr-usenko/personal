import type { ContactTopic } from '../lib/contact/validate';
import type { CvLocale, Locale, LOCALE_INFO } from '../lib/locales';
import type { Cv, OpenTo, Tier } from './schema';
import { wordsEn } from './words.en';
import { wordsEs } from './words.es';
import { wordsUk } from './words.uk';

type Status = Cv['identity']['availability']['status'];

/** A page's title and description, as search results and link previews show them. */
interface PageMeta {
  title: string;
  description: string;
}

/**
 * The words that every language's pages show: headings, buttons, labels, and what only a screen reader says (translations
 * spec §5). Those are the home page, the contact result pages and the social card; what a CV page adds is in
 * `CvPageWords`. A language's file, `words.<lang>.ts`, holds all of them, so a missing one fails the type check. What the
 * site says about Oleksandr is in the CV data, not here.
 */
export interface SiteWords {
  /** Each language's name, in this language: what a screen reader hears after a code ("ES, Spanish"). */
  languageNames: Record<Locale, string>;
  /** Sentences built from parts: written per language as functions, never assembled from translated words (spec §5). */
  format: {
    /** "Oct 2025 – Oct 2026", from "YYYY-MM" dates; an open end is "present". */
    period(start: string, end: string | 'present'): string;
    /** "Available now for full-time roles and B2B contracts, from Valencia (CET)" */
    availabilityLine(status: Status, openTo: readonly OpenTo[], city: string, timezone: string): string;
    /** "core skill" */
    tier: Record<Tier, string>;
  };
  meta: Record<'home' | 'sent' | 'notSent', PageMeta>;
  layout: { skipLink: string };
  header: {
    navLabel: string;
    portfolio: string;
    experience: string;
    skills: string;
    contact: string;
    cv: string;
    modeLabel: string;
    languageLabel: string;
  };
  hero: { write: string; downloadCv: string; portraitAlt(name: string): string; skillsLabel: string };
  portfolio: { title: string; intro: string; product: string; built: string; stackLabel(name: string): string };
  experience: { title: string; more: string };
  skills: { title: string; spoken: string; education: string };
  contact: {
    title: string;
    intro: string;
    privacy: string;
    direct: string;
    emailLabel: string;
    submit: string;
    fields: {
      name: string;
      email: string;
      topicLegend: string;
      topics: Record<ContactTopic, string>;
      message: string;
      honeypot: string;
    };
    /** The button while a message is on its way. */
    sending: string;
    /** "Message sent.", then when to expect a reply: the success line in place, and the page a plain post lands on. */
    sentTitle: string;
    sentDetail: string;
    notSentTitle: string;
    /** Why a message wasn't sent. The email address, as a link, follows each. */
    errors: {
      generic: string;
      rate_limited: string;
      send_failed: string;
      /** Only a visitor without JavaScript sees this one: with it, each field shows its own message. */
      invalid: string;
    };
    /** What the endpoint says about each field it rejects (`validate.ts`). */
    invalid: { name: string; email: string; topic: string; messageShort: string; messageLong: string };
  };
  /** The links on the pages that a plain post of the contact form lands on. */
  result: { backHome: string; backToForm: string };
  /** What `ExternalLink.astro` adds for a screen reader, and what stands for the "@" of an address without JavaScript. */
  links: { newTab: string; emailAt: string };
}

/** The words that only a CV page shows, for a language that has one. */
export interface CvPageWords {
  meta: { cv: PageMeta };
  cv: {
    navLabel: string;
    back: string;
    facts: { availability: string; openTo: string; basedIn: string; mainStack: string };
    sections: {
      summary: string;
      experience: string;
      portfolio: string;
      skills: string;
      education: string;
      languages: string;
    };
    /** "Stack", before a colon and a list of technologies. */
    stack: string;
  };
  format: {
    /** "Available now" */
    status: Record<Status, string>;
    /** "Full-time roles and B2B contracts" */
    openTo(openTo: readonly OpenTo[]): string;
    /** "Available now for full-time roles and B2B contracts" */
    availabilityShort(status: Status, openTo: readonly OpenTo[]): string;
  };
}

/** All the words of a language with a CV of its own. */
export type PageWords = SiteWords & CvPageWords;

/**
 * What a language that borrows the English CV says about it: heard after "CV" on a link, ", in English" in its own words.
 */
export interface BorrowedCvWords {
  englishCv: { note: string };
}

/** The words a language has, by whether it has a CV of its own (`ownCv`). One line more, or one less, is a type error. */
export type WordsFor<Own extends boolean> = Own extends true ? PageWords : SiteWords & BorrowedCvWords;

export const WORDS: { [L in Locale]: WordsFor<(typeof LOCALE_INFO)[L]['ownCv']> } = {
  en: wordsEn,
  es: wordsEs,
  uk: wordsUk,
};

/** The words of a language's pages, without a CV page's: a part that every language renders can't reach for those. */
export function wordsFor(locale: Locale): SiteWords {
  return WORDS[locale];
}

/** The words of a CV page, and of the site around it. */
export function cvWordsFor(locale: CvLocale): PageWords {
  return WORDS[locale];
}

/** What a page's links to the CV add for a screen reader when it is the English one; undefined for a language's own. */
export function englishCvNote(
  locale: Locale,
  words: Record<string, SiteWords & Partial<BorrowedCvWords>> = WORDS,
): string | undefined {
  return words[locale]!.englishCv?.note;
}

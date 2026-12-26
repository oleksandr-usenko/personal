import type { ContactTopic } from '../lib/contact/validate';
import type { Locale } from '../lib/locales';
import type { Cv, OpenTo, Tier } from './schema';
import { wordsEn } from './words.en';
import { wordsEs } from './words.es';

type Status = Cv['identity']['availability']['status'];

/**
 * The words the pages themselves use, for every language: headings, buttons, labels, and what only a screen reader
 * says (translations spec §5). A language's file, `words.<lang>.ts`, holds all of them, so a missing one fails the type
 * check. What the site says about Oleksandr is in the CV data, not here.
 */
export interface PageWords {
  /** Each language's name, in this language: what a screen reader hears after a code ("ES, Spanish"). */
  languageNames: Record<Locale, string>;
  /** Sentences built from parts: written per language as functions, never assembled from translated words (spec §5). */
  format: {
    /** "Oct 2025 – Oct 2026", from "YYYY-MM" dates; an open end is "present". */
    period(start: string, end: string | 'present'): string;
    /** "Available now" */
    status: Record<Status, string>;
    /** "Full-time roles and B2B contracts" */
    openTo(openTo: readonly OpenTo[]): string;
    /** "Available now for full-time roles and B2B contracts" */
    availabilityShort(status: Status, openTo: readonly OpenTo[]): string;
    /** "Available now for full-time roles and B2B contracts, from Valencia (CET)" */
    availabilityLine(status: Status, openTo: readonly OpenTo[], city: string, timezone: string): string;
    /** "core skill" */
    tier: Record<Tier, string>;
  };
  /** Each page's title and description, as search results and link previews show them. */
  meta: Record<'home' | 'cv' | 'sent' | 'notSent', { title: string; description: string }>;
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
  /** What `ExternalLink.astro` adds for a screen reader, and what stands for the "@" of an address without JavaScript. */
  links: { newTab: string; emailAt: string };
}

const WORDS: Record<Locale, PageWords> = { en: wordsEn, es: wordsEs };

/** The words of a language's pages. */
export function wordsFor(locale: Locale): PageWords {
  return WORDS[locale];
}

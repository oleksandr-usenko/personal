import { describe, expect, it, vi } from 'vitest';
import { CV_PAGE_WORDS } from '../../scripts/translation-rows';
import { cv } from '../../src/data/cv';
import {
  checkText,
  cvFor,
  HOME_BULLETS,
  homeBullets,
  homeCvFor,
  localizeCv,
  sourcedOf,
  staleSources,
  textProblems,
  type CvTextFor,
  type HomeCvText,
} from '../../src/data/cv-text';
import type { Cv } from '../../src/data/schema';
import { englishCvNote, wordsFor, type PageWords, type SiteWords, type WordsFor } from '../../src/data/words';
import { wordsUk } from '../../src/data/words.uk';
import { cvLink, LOCALE_INFO, LOCALES, ownsCv, type Locale } from '../../src/lib/locales';
import { standInText } from '../helpers/stand-in-text';
import { stringsIn } from '../helpers/strings-in';
import { wordAt } from '../helpers/word-at';

// A language that borrows the English CV (`ownCv: false`, translations spec §2) holds what its own pages show and nothing
// of a CV page. Ukrainian does, and `cv-text.test.ts` checks its text; most of these are stand-ins, which a test can break.

// The types, which `pnpm check` reads: each line below a `@ts-expect-error` has to be an error.
const site = {} as SiteWords;
const ok: WordsFor<false> = { ...site, englishCv: { note: ', in English' } };
// @ts-expect-error a borrowed language has no words for a CV page
const extraCv: WordsFor<false> = { ...site, englishCv: { note: '' }, cv: {} as PageWords['cv'] };
// @ts-expect-error nor a title for one
const extraMeta: WordsFor<false> = { ...site, englishCv: { note: '' }, meta: { ...site.meta, cv: { title: '', description: '' } } };
// @ts-expect-error nor the CV page's status words
const extraFormat: WordsFor<false> = { ...site, englishCv: { note: '' }, format: { ...site.format, status: {} as PageWords['format']['status'] } };
// @ts-expect-error a language with a CV of its own needs them all
const tooLittle: WordsFor<true> = site;
// @ts-expect-error the home page's words have no CV page's
wordsFor('en').cv;
const text = {} as HomeCvText;
// @ts-expect-error no summary where no page shows one
const extraSummary: CvTextFor<false> = { ...text, identity: { ...text.identity, summary: { from: '', text: '' } } };
void [ok, extraCv, extraMeta, extraFormat, tooLittle, extraSummary];

/**
 * A correct text of such a language that says everything in English, like `standInText`. `bullets` is how many the first
 * job has; the other roles have those the home page shows. `labels` are translated, and all the others kept.
 */
function standIn(
  data: Cv,
  { bullets = HOME_BULLETS, labels = {} }: { bullets?: number; labels?: Record<string, string> } = {},
): HomeCvText {
  const { identity, experience, projects, kept } = structuredClone(standInText(data));
  const first = data.experience.find(({ project }) => project === undefined);
  const shown = (id: string) => homeBullets(data.experience.find((role) => role.id === id)!).length;
  return {
    identity: { role: identity.role, headline: identity.headline },
    experience: Object.fromEntries(
      Object.entries(experience).map(([id, role]) => [
        id,
        { ...role, bullets: role.bullets.slice(0, id === first?.id ? bullets : shown(id)) },
      ]),
    ),
    projects: Object.fromEntries(Object.entries(projects).map(([id, { cvBullets, ...shown }]) => [id, shown])),
    labels,
    kept: kept.filter((label) => label !== data.identity.location.country && !Object.hasOwn(labels, label)),
  };
}

describe('the text of a language that borrows the English CV', () => {
  it("has each role's bullets that the home page shows, no fewer and no more", () => {
    const problems = (bullets: number) => textProblems(cv, standIn(cv, { bullets }), false);
    expect(problems(HOME_BULLETS)).toEqual([]);
    expect(problems(HOME_BULLETS + 1)).toEqual([expect.stringMatching(/bullets/)]);
    expect(problems(HOME_BULLETS - 1)).toEqual([expect.stringMatching(/bullets/)]);
  });

  it('has no label that only a CV page shows', () => {
    const text = standIn(cv, { labels: { [cv.identity.location.country]: 'X' } });
    expect(textProblems(cv, text, false)).toEqual([expect.stringMatching(/no page/)]);
  });

  // The types refuse these too, but the build doesn't check types.
  it('is told apart from the text of a language with a CV of its own', () => {
    const onlyOnCv = [
      ...['summary', 'workAuthorization', 'remoteNote'].map((key) => `identity.${key}`),
      ...cv.experience
        .filter((role) => role.bullets.length > homeBullets(role).length)
        .map(({ id }) => `experience.${id}.bullets`),
      ...cv.projects.filter(({ cvBullets }) => cvBullets.length > 0).map(({ id }) => `projects.${id}.cvBullets`),
      `labels.${cv.identity.location.country}`,
    ].sort();
    const paths = (problems: string[]) => problems.map((problem) => problem.replace(/:.*$/, '')).sort();
    expect(paths(textProblems(cv, standInText(cv), false))).toEqual(onlyOnCv);
    expect(paths(textProblems(cv, standIn(cv), true))).toEqual(onlyOnCv);
  });

  it('is checked by what the language has, whatever the text looks like', () => {
    expect(() => checkText(cv, standInText(cv), false, 'cv.xx.ts')).toThrow(
      "cv.xx.ts doesn't fit cv.ts:\nidentity.summary: no page of this language shows it",
    );
    expect(() => checkText(cv, standIn(cv), true, 'cv.xx.ts')).toThrow(
      "cv.xx.ts doesn't fit cv.ts:\nidentity.summary: missing",
    );
    expect(() => checkText(cv, standIn(cv), false, 'cv.xx.ts')).not.toThrow();
    expect(() => checkText(cv, standInText(cv), true, 'cv.xx.ts')).not.toThrow();
  });

  it('is read for what it holds', () => {
    const own = standIn(cv);
    const held = stringsIn(own)
      .filter(({ path }) => path.endsWith('.from'))
      .map(({ path }) => path.replace(/\.from$/, ''));
    expect(sourcedOf(cv, own).map(({ path }) => path).sort()).toEqual(held.sort());
    expect(staleSources(cv, own)).toEqual([]);
    own.experience.ctaima!.bullets[0]!.from = 'An older bullet.';
    expect(staleSources(cv, own)).toEqual([expect.stringContaining('experience.ctaima.bullets[0]: made from "An older')]);
  });

  it('leaves only facts in English on its pages, once every sentence and label is translated', () => {
    const own = standIn(cv, { labels: Object.fromEntries(standIn(cv).kept.map((label) => [label, `«${label}»`])) });
    for (const { sourced } of sourcedOf(cv, own)) sourced.text = `«${sourced.from}»`;
    const local = localizeCv(cv, own);
    expect(local.identity.name).toBe(`«${cv.identity.name}»`);
    const english = stringsIn(local).filter(({ value }) => !/^«.*»$/.test(value));
    expect([...new Set(english.map(({ path }) => path.replace(/\[\d+\]/g, '[]')))].sort()).toEqual(
      [
        ...['stackLine', 'email', 'location.countryCode', 'location.timezone'].map((key) => `identity.${key}`),
        ...['availability.status', 'availability.openTo[]'].map((key) => `identity.${key}`),
        ...['linkedin', 'github', 'website'].map((key) => `identity.links.${key}`),
        ...['id', 'company', 'companyNote', 'project', 'start', 'end', 'stack[]'].map((key) => `experience[].${key}`),
        ...['id', 'name', 'url', 'stack[]'].map((key) => `projects[].${key}`),
        'skillTags[].tier',
        'education[].year',
      ].sort(),
    );
  });
});

describe('the build', () => {
  /** Loads the CV data as the build does, with this text as Spanish's, and Spanish with a CV of its own or without. */
  async function load(cvEs: HomeCvText, ownCv: boolean) {
    const owns = (locale: Locale) => (locale === 'es' ? ownCv : LOCALE_INFO[locale].ownCv);
    vi.resetModules();
    vi.doMock('../../src/data/cv.es', () => ({ cvEs }));
    vi.doMock('../../src/lib/locales', async (original) => ({
      ...(await original<object>()),
      ownsCv: owns,
      CV_LOCALES: LOCALES.filter((locale) => owns(locale)),
    }));
    try {
      const { cvFor, homeCvFor } = await import('../../src/data/cv-text');
      return { cvFor, homeCvFor };
    } finally {
      vi.doUnmock('../../src/data/cv.es');
      vi.doUnmock('../../src/lib/locales');
      vi.resetModules();
    }
  }

  it('takes the text of a language as the list of languages has it', async () => {
    const borrowed = await load(standIn(cv), false);
    expect(borrowed.homeCvFor('es')).toEqual(homeCvFor('en'));
    const own = await load(standInText(cv), true);
    expect(own.cvFor('es').identity.summary).toBe(cv.identity.summary);
  });

  // The type check lets this one through: a `CvText` has all that a `HomeCvText` has.
  it("stops on a CV page's text where the language borrows the English CV", async () => {
    await expect(load(standInText(cv), false)).rejects.toThrow(
      "cv.es.ts doesn't fit cv.ts:\nidentity.summary: no page of this language shows it",
    );
  });

  it("stops on a home page's text where the language has a CV of its own", async () => {
    await expect(load(standIn(cv), true)).rejects.toThrow("cv.es.ts doesn't fit cv.ts:\nidentity.summary: missing");
  });
});

describe("the home page's part of the CV", () => {
  it('holds nothing that only a CV page shows, in any language', () => {
    expect(JSON.stringify(homeCvFor('en'))).not.toContain(cv.identity.summary);
    for (const locale of LOCALES) {
      const { identity, projects } = homeCvFor(locale);
      for (const key of ['summary', 'workAuthorization']) expect(identity, locale).not.toHaveProperty(key);
      for (const key of ['country', 'remoteNote']) expect(identity.location, locale).not.toHaveProperty(key);
      for (const project of projects) expect(project, locale).not.toHaveProperty('cvBullets');
    }
  });

  it("shows each job's first bullets, and none of a product that has a tile of its own", () => {
    const shown = (locale: Locale) => homeCvFor(locale).experience.map(({ bullets }) => bullets);
    const first = ({ experience }: Pick<Cv, 'experience'>) =>
      experience.map(({ id, bullets }) => (id === 'own-product' ? [] : bullets.slice(0, HOME_BULLETS)));
    expect(shown('en')).toEqual(first(cv));
    expect(shown('es')).toEqual(first(cvFor('es')));
    expect(shown('uk').map(({ length }) => length)).toEqual(first(cv).map(({ length }) => length));
  });
});

describe('the words of a listed language', () => {
  it('have what only a CV page shows where the language has a CV of its own, and none of it elsewhere', () => {
    for (const locale of LOCALES) {
      const held = CV_PAGE_WORDS.filter((path) => wordAt(wordsFor(locale), path) !== undefined);
      expect(held, locale).toEqual(ownsCv(locale) ? CV_PAGE_WORDS : []);
    }
  });
});

describe("a page's links to the CV", () => {
  // A made-up language: Ukrainian's own entry repeats the English addresses, so it can't show which ones are read.
  const xx = 'xx' as Locale;
  // Addresses of its own, which no link may lead to: a language that borrows the CV has no page and no PDF there.
  const own = { home: '/xx', cv: '/xx/cv', pdf: '/xx.pdf', pdfName: 'XX.pdf' };
  const infos = { en: LOCALE_INFO.en, xx: { ...LOCALE_INFO.en, ...own, ownCv: false } };

  it("lead to the language's own, or to the English one, named as English", () => {
    expect(cvLink('en')).toEqual({ href: '/cv', pdf: LOCALE_INFO.en.pdf, pdfName: LOCALE_INFO.en.pdfName });
    expect(cvLink('es')).toEqual({ href: '/es/cv', pdf: LOCALE_INFO.es.pdf, pdfName: LOCALE_INFO.es.pdfName });
    expect(ownsCv(xx, infos)).toBe(false);
    for (const link of [cvLink(xx, infos), cvLink('uk')]) expect(link).toEqual({ ...cvLink('en'), hreflang: 'en' });
  });

  it("carry the language's note where the CV is in English", () => {
    expect(englishCvNote(xx, { xx: { ...wordsFor('en'), englishCv: { note: ', in English' } } })).toBe(', in English');
    expect(englishCvNote('uk')).toBe(wordsUk.englishCv.note);
  });

  it('carry no note where the CV is in the language of the page', () => {
    expect(englishCvNote('es')).toBeUndefined();
    expect(englishCvNote('en')).toBeUndefined();
  });
});

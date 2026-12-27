import { describe, expect, it } from 'vitest';
import { cv } from '../../src/data/cv';
import {
  HOME_BULLETS,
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
import { cvLink, LOCALE_INFO, LOCALES, type Locale } from '../../src/lib/locales';
import { standInText } from '../helpers/stand-in-text';
import { stringsIn } from '../helpers/strings-in';

// A language that borrows the English CV (`ownCv: false`, translations spec §2) holds what its own pages show and nothing
// of a CV page. No language does yet, so these are stand-ins.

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
 * role has; the others have those the home page shows. `labels` are translated, and all the others kept.
 */
function standIn(
  data: Cv,
  { bullets = HOME_BULLETS, labels = {} }: { bullets?: number; labels?: Record<string, string> } = {},
): HomeCvText {
  const { identity, experience, projects, kept } = structuredClone(standInText(data));
  const [first] = data.experience;
  return {
    identity: { role: identity.role, headline: identity.headline },
    experience: Object.fromEntries(
      Object.entries(experience).map(([id, role]) => [
        id,
        { ...role, bullets: role.bullets.slice(0, id === first?.id ? bullets : HOME_BULLETS) },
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
      ...cv.experience.filter(({ bullets }) => bullets.length > HOME_BULLETS).map(({ id }) => `experience.${id}.bullets`),
      ...cv.projects.filter(({ cvBullets }) => cvBullets.length > 0).map(({ id }) => `projects.${id}.cvBullets`),
      `labels.${cv.identity.location.country}`,
    ].sort();
    const paths = (problems: string[]) => problems.map((problem) => problem.replace(/:.*$/, '')).sort();
    expect(paths(textProblems(cv, standInText(cv), false))).toEqual(onlyOnCv);
    expect(paths(textProblems(cv, standIn(cv), true))).toEqual(onlyOnCv);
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

  it('leaves only facts in English on its pages, and the name where the language keeps it', () => {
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
        ...['id', 'company', 'companyNote', 'start', 'end', 'stack[]'].map((key) => `experience[].${key}`),
        ...['id', 'name', 'url', 'stack[]'].map((key) => `projects[].${key}`),
        'skillTags[].tier',
        'education[].year',
      ].sort(),
    );
  });
});

describe("the home page's part of the CV", () => {
  it('holds nothing that only a CV page shows, in any language', () => {
    expect(JSON.stringify(homeCvFor('en'))).not.toContain(cv.identity.summary);
    for (const role of homeCvFor('es').experience) expect(role.bullets.length).toBeLessThanOrEqual(HOME_BULLETS);
    for (const locale of LOCALES) {
      const { identity, projects } = homeCvFor(locale);
      for (const key of ['summary', 'workAuthorization']) expect(identity, locale).not.toHaveProperty(key);
      for (const key of ['country', 'remoteNote']) expect(identity.location, locale).not.toHaveProperty(key);
      for (const project of projects) expect(project, locale).not.toHaveProperty('cvBullets');
    }
  });

  it("shows each role's first bullets", () => {
    expect(homeCvFor('en').experience.map(({ bullets }) => bullets)).toEqual(
      cv.experience.map(({ bullets }) => bullets.slice(0, HOME_BULLETS)),
    );
  });
});

describe("a page's links to the CV", () => {
  const infos = { en: LOCALE_INFO.en, xx: { ...LOCALE_INFO.en, home: '/xx', ownCv: false } };

  it("lead to the language's own, or to the English one, named as English", () => {
    expect(cvLink('en')).toEqual({ href: '/cv', pdf: LOCALE_INFO.en.pdf, pdfName: LOCALE_INFO.en.pdfName });
    expect(cvLink('es')).toEqual({ href: '/es/cv', pdf: LOCALE_INFO.es.pdf, pdfName: LOCALE_INFO.es.pdfName });
    expect(cvLink('xx' as Locale, infos)).toMatchObject({ href: '/cv', hreflang: 'en' });
  });

  it('carry no note where the CV is in the language of the page', () => {
    expect(englishCvNote('es')).toBeUndefined();
    expect(englishCvNote('en')).toBeUndefined();
  });
});

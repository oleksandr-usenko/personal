import { LOCALES, type Locale } from '../lib/locales';
import { cv } from './cv';
import { cvEs } from './cv.es';
import type { Cv } from './schema';

/**
 * The CV data's sentences in other languages (translations spec §5). Every fact stays once, in `cv.ts`; a language adds
 * `cv.<lang>.ts` with its text for them, checked here against the data, and a formal page reads the result, `cvFor`.
 */

/** A translated sentence, and the English sentence it was made from, word for word. */
export interface Sourced {
  from: string;
  text: string;
}

/** One language's text for the CV data. Roles and projects go by their id, bullets by their order. */
export interface CvText {
  identity: { role: Sourced; headline: Sourced; summary: Sourced; workAuthorization: Sourced; remoteNote: Sourced };
  experience: Record<string, { title: Sourced; location: Sourced; bullets: Sourced[] }>;
  projects: Record<
    string,
    {
      role: Sourced;
      status?: Sourced;
      product: Sourced;
      /** On a side project only: no page shows a work project's. */
      built?: Sourced;
      cvBullets: Sourced[];
    }
  >;
  /** Short labels that are translated: the English label, then this language's. */
  labels: Record<string, string>;
  /** Short labels that stay as they are, each named here on purpose (spec §5). */
  kept: readonly string[];
}

type Project = Cv['projects'][number];

/**
 * The CV as a formal page shows it. What no formal page shows is gone from the type, so a page can't show it
 * untranslated. `work` tells a work project from a side project, whose `built` the home page shows.
 */
export type LocalProject = Omit<Project, 'built' | 'outcome' | 'milestones'> & { work: boolean; built?: string };
export type LocalCv = Omit<Cv, 'projects'> & { projects: LocalProject[] };

/** Every language but English, which needs no text of its own. */
export type TranslatedLocale = Exclude<Locale, 'en'>;

/** Each language's text, from its `cv.<lang>.ts`. */
export const CV_TEXTS: Record<TranslatedLocale, CvText> = { es: cvEs };

/** Whether a project is a job's: its English role names the company, "Senior frontend developer, CTAIMA". */
function isWork(cv: Cv, project: Project): boolean {
  return cv.experience.some((job) => project.role.endsWith(`, ${job.company}`));
}

/** The CV in English, as a formal page shows it. */
export function shownCv(cv: Cv): LocalCv {
  return {
    ...cv,
    projects: cv.projects.map((project) => {
      const { built, outcome, milestones, ...shown } = project;
      return isWork(cv, project) ? { ...shown, work: true } : { ...shown, work: false, built };
    }),
  };
}

/** The short labels of the data (spec §5), each once: "TypeScript" is both a skill tag and an item of a skill group. */
function shortLabels({ identity, skillTags, skillGroups, education, languages }: Cv): Set<string> {
  return new Set([
    identity.location.city,
    identity.location.country,
    ...skillTags.map((tag) => tag.name),
    ...skillGroups.flatMap((group) => [group.label, ...group.items]),
    ...education.flatMap((entry) => [entry.degree, entry.institution]),
    ...languages.flatMap((language) => [language.name, language.level]),
  ]);
}

/** What is wrong with a list of sentences that go by their order: another number of them than in English. */
function countProblems(path: string, english: string[], sourced: Sourced[]): string[] {
  return english.length === sourced.length ? [] : [`${path}: ${sourced.length} of them, and ${english.length} in cv.ts`];
}

/** What is wrong with a sentence that only some projects have. */
function presenceProblems(path: string, wanted: boolean, sourced: Sourced | undefined, extra: string): string[] {
  if (wanted === (sourced !== undefined)) return [];
  return [`${path}: ${wanted ? 'missing' : extra}`];
}

/** Every missing, empty, extra or doubled entry of a language's text, by its path; none when it fits the data. */
export function textProblems(cv: Cv, text: CvText): string[] {
  const strays = (list: 'experience' | 'projects') =>
    Object.keys(text[list])
      .filter((id) => !cv[list].some((entry) => entry.id === id))
      .map((id) => `${list}.${id}: cv.ts has none with this id`);
  const labels = shortLabels(cv);
  const listed = [...Object.keys(text.labels), ...text.kept];
  return [
    ...cv.experience.flatMap(({ id, bullets }) => {
      const path = `experience.${id}`;
      if (!Object.hasOwn(text.experience, id)) return [`${path}: missing`];
      return countProblems(`${path}.bullets`, bullets, text.experience[id]!.bullets);
    }),
    ...strays('experience'),
    ...cv.projects.flatMap((project) => {
      const path = `projects.${project.id}`;
      if (!Object.hasOwn(text.projects, project.id)) return [`${path}: missing`];
      const { status, built, cvBullets } = text.projects[project.id]!;
      return [
        ...presenceProblems(`${path}.status`, project.status !== undefined, status, 'the project has none in cv.ts'),
        ...presenceProblems(`${path}.built`, !isWork(cv, project), built, "no page shows a work project's"),
        ...countProblems(`${path}.cvBullets`, project.cvBullets, cvBullets),
      ];
    }),
    ...strays('projects'),
    ...sourcedOf(cv, text)
      .filter(({ sourced }) => sourced.text.trim() === '')
      .map(({ path }) => `${path}: empty`),
    ...Object.entries(text.labels)
      .filter(([, translated]) => translated.trim() === '')
      .map(([label]) => `labels.${label}: empty`),
    ...[...labels]
      .filter((label) => !listed.includes(label))
      .map((label) => `labels.${label}: neither translated nor kept`),
    ...[...new Set(listed)].flatMap((label) => {
      if (!labels.has(label)) return [`labels.${label}: no short label of cv.ts`];
      const times = listed.filter((other) => other === label).length;
      return times === 1 ? [] : [`labels.${label}: listed ${times} times in labels and kept together`];
    }),
  ];
}

/** Every sentence a language's text holds, by its path, with the English one the data has now. */
export function sourcedOf(cv: Cv, text: CvText): { path: string; english: string; sourced: Sourced }[] {
  const pair = (path: string, english: string | undefined, sourced: Sourced | undefined) =>
    english === undefined || sourced === undefined ? [] : [{ path, english, sourced }];
  const pairs = (path: string, english: string[], sourced: Sourced[]) =>
    english.flatMap((sentence, at) => pair(`${path}[${at}]`, sentence, sourced[at]));
  const { identity } = cv;
  return [
    ...pair('identity.role', identity.role, text.identity.role),
    ...pair('identity.headline', identity.headline, text.identity.headline),
    ...pair('identity.summary', identity.summary, text.identity.summary),
    ...pair('identity.workAuthorization', identity.workAuthorization, text.identity.workAuthorization),
    ...pair('identity.remoteNote', identity.location.remoteNote, text.identity.remoteNote),
    ...cv.experience.flatMap((job) => {
      const path = `experience.${job.id}`;
      const own = text.experience[job.id];
      if (own === undefined) return [];
      return [
        ...pair(`${path}.title`, job.title, own.title),
        ...pair(`${path}.location`, job.location, own.location),
        ...pairs(`${path}.bullets`, job.bullets, own.bullets),
      ];
    }),
    ...cv.projects.flatMap((project) => {
      const path = `projects.${project.id}`;
      const own = text.projects[project.id];
      if (own === undefined) return [];
      return [
        ...pair(`${path}.role`, project.role, own.role),
        ...pair(`${path}.status`, project.status, own.status),
        ...pair(`${path}.product`, project.product, own.product),
        ...pair(`${path}.built`, project.built, own.built),
        ...pairs(`${path}.cvBullets`, project.cvBullets, own.cvBullets),
      ];
    }),
  ];
}

/** The translations made from an English sentence that has changed since, each with what to do about it. */
export function staleSources(cv: Cv, text: CvText): string[] {
  return sourcedOf(cv, text)
    .filter(({ english, sourced }) => sourced.from !== english)
    .map(
      ({ path, english, sourced }) =>
        `${path}: made from "${sourced.from}"; the English is now "${english}". ` +
        'Read the translation again, then copy the new English into `from`.',
    );
}

/**
 * The CV in another language. A text that doesn't fit the data stops it, by the name of its file where it has one:
 * English never stands in for what is missing.
 */
export function localizeCv(cv: Cv, text: CvText, file = 'A translation'): LocalCv {
  const problems = textProblems(cv, text);
  if (problems.length > 0) throw new Error(`${file} doesn't fit cv.ts:\n${problems.join('\n')}`);
  const shown = shownCv(cv);
  // A label that isn't translated is on the text's list of those that stay: textProblems has seen to that.
  const label = (english: string) => (Object.hasOwn(text.labels, english) ? text.labels[english]! : english);
  const { role, headline, summary, workAuthorization, remoteNote } = text.identity;
  const { location } = shown.identity;
  return {
    identity: {
      ...shown.identity,
      role: role.text,
      headline: headline.text,
      summary: summary.text,
      workAuthorization: workAuthorization.text,
      location: {
        ...location,
        city: label(location.city),
        country: label(location.country),
        remoteNote: remoteNote.text,
      },
    },
    experience: shown.experience.map((job) => {
      const own = text.experience[job.id]!;
      return {
        ...job,
        title: own.title.text,
        location: own.location.text,
        bullets: own.bullets.map((bullet) => bullet.text),
      };
    }),
    projects: shown.projects.map((project) => {
      const own = text.projects[project.id]!;
      return {
        ...project,
        role: own.role.text,
        ...(own.status && { status: own.status.text }),
        product: own.product.text,
        ...(own.built && { built: own.built.text }),
        cvBullets: own.cvBullets.map((bullet) => bullet.text),
      };
    }),
    skillTags: shown.skillTags.map((tag) => ({ ...tag, name: label(tag.name) })),
    skillGroups: shown.skillGroups.map((group) => ({ label: label(group.label), items: group.items.map(label) })),
    education: shown.education.map((entry) => ({
      ...entry,
      degree: label(entry.degree),
      institution: label(entry.institution),
    })),
    languages: shown.languages.map((language) => ({ name: label(language.name), level: label(language.level) })),
  };
}

// Made when the module loads, so a text that doesn't fit the data fails the build, whichever page is built first.
const SHOWN = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    locale === 'en' ? shownCv(cv) : localizeCv(cv, CV_TEXTS[locale], `cv.${locale}.ts`),
  ]),
) as Record<Locale, LocalCv>;

/** The CV data that a language's formal pages show. */
export function cvFor(locale: Locale): LocalCv {
  return SHOWN[locale];
}

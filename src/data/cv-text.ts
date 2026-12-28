import { CV_LOCALES, LOCALES, ownsCv, type CvLocale, type Locale, type LOCALE_INFO } from '../lib/locales';
import { cv } from './cv';
import { cvEs } from './cv.es';
import { cvUk } from './cv.uk';
import type { Cv } from './schema';

/**
 * The CV data's sentences in other languages (translations spec §5). Every fact stays once, in `cv.ts`; a language adds
 * `cv.<lang>.ts` with its text for them, checked here against the data. A home page reads the result as `homeCvFor`, a CV
 * page as `cvFor`. A language that borrows the English CV (`ownCv: false`) has only what a home page shows.
 */

/** How many of a job's bullets a home page shows, the first ones: it is the condensed view (site spec §5). */
export const HOME_BULLETS = 4;

/**
 * The bullets of a role that a home page shows. A product of Oleksandr's own has none there: its tile in the Portfolio
 * tells what was built, and no page tells that twice. The CV page lists the product as a role alone, with every bullet.
 */
export function homeBullets({ project, bullets }: Pick<Cv['experience'][number], 'project' | 'bullets'>): string[] {
  return project === undefined ? bullets.slice(0, HOME_BULLETS) : [];
}

/** A translated sentence, and the English sentence it was made from, word for word. */
export interface Sourced {
  from: string;
  text: string;
}

/**
 * One language's text for what its home page shows of the CV data. Roles and projects go by their id, bullets by their
 * order.
 */
export interface HomeCvText {
  identity: { role: Sourced; headline: Sourced };
  /** Every bullet of a role, or only its `homeBullets` in a language that borrows the English CV. */
  experience: Record<string, { title: Sourced; location: Sourced; bullets: Sourced[] }>;
  projects: Record<
    string,
    {
      role: Sourced;
      status?: Sourced;
      product: Sourced;
      /** On a side project only: no page shows a work project's. */
      built?: Sourced;
    }
  >;
  /** Short labels that are translated: the English label, then this language's. */
  labels: Record<string, string>;
  /** Short labels that stay as they are, each named here on purpose (spec §5). */
  kept: readonly string[];
}

/** The text of a language with a CV of its own: what the CV page shows too. */
export interface CvText extends HomeCvText {
  identity: HomeCvText['identity'] & { summary: Sourced; workAuthorization: Sourced; remoteNote: Sourced };
  projects: Record<string, HomeCvText['projects'][string] & { cvBullets: Sourced[] }>;
}

/** The text a language has, by whether it has a CV of its own (`ownCv`). */
export type CvTextFor<Own extends boolean> = Own extends true ? CvText : HomeCvText;

type Project = Cv['projects'][number];

/**
 * The CV as a formal page shows it. What no formal page shows is gone from the type, so a page can't show it
 * untranslated. `work` tells a work project from a side project, whose `built` the home page shows.
 */
export type LocalProject = Omit<Project, 'built' | 'outcome' | 'milestones'> & { work: boolean; built?: string };
export type LocalCv = Omit<Cv, 'projects'> & { projects: LocalProject[] };

type Identity = LocalCv['identity'];

/**
 * The part of it that a home page, its social image and its structured data read, with a role's `homeBullets` only.
 * What a language words for its CV page alone is gone from the type as well: a language that borrows the English CV has no
 * text for it. The stack line and `showOnCv` stay, though only the CV page reads them: they are the same in every language.
 */
export type HomeCv = Omit<LocalCv, 'identity' | 'projects'> & {
  identity: Omit<Identity, 'summary' | 'workAuthorization' | 'location'> & {
    location: Omit<Identity['location'], 'country' | 'remoteNote'>;
  };
  projects: Omit<LocalProject, 'cvBullets'>[];
};

/** Every language but English, which needs no text of its own. */
export type TranslatedLocale = Exclude<Locale, 'en'>;

/** Each language's text, from its `cv.<lang>.ts`. */
export const CV_TEXTS: { [L in TranslatedLocale]: CvTextFor<(typeof LOCALE_INFO)[L]['ownCv']> } = {
  es: cvEs,
  uk: cvUk,
};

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

/** The part of a CV that a home page shows. */
function homePart({ identity, experience, projects, ...lists }: LocalCv): HomeCv {
  const { summary, workAuthorization, location, ...shown } = identity;
  const { country, remoteNote, ...place } = location;
  return {
    ...lists,
    identity: { ...shown, location: place },
    experience: experience.map((role) => ({ ...role, bullets: homeBullets(role) })),
    projects: projects.map(({ cvBullets, ...project }) => project),
  };
}

/**
 * The short labels of the data that a language's pages show (spec §5), each once: "TypeScript" is both a skill tag and an
 * item of a skill group. Only a CV page shows the country.
 */
function shortLabels({ identity, skillTags, skillGroups, education, languages }: Cv, ownCv: boolean): Set<string> {
  return new Set([
    identity.name,
    identity.location.city,
    ...(ownCv ? [identity.location.country] : []),
    ...skillTags.map((tag) => tag.name),
    ...skillGroups.flatMap((group) => [group.label, ...group.items]),
    ...education.flatMap((entry) => [entry.degree, entry.institution]),
    ...languages.flatMap((language) => [language.name, language.level]),
  ]);
}

/** What is wrong with a list of sentences that go by their order: another number of them than the pages show. */
function countProblems(path: string, shown: number, sourced: Sourced[]): string[] {
  return shown === sourced.length ? [] : [`${path}: ${sourced.length} of them, and this language's pages show ${shown}`];
}

/** What is wrong with a sentence that only some projects or some languages have. */
function presenceProblems(path: string, wanted: boolean, sourced: Sourced | undefined, extra: string): string[] {
  if (wanted === (sourced !== undefined)) return [];
  return [`${path}: ${wanted ? 'missing' : extra}`];
}

const NOT_SHOWN = 'no page of this language shows it';

/**
 * Every missing, empty, extra or doubled entry of a language's text, by its path; none when it fits the data. A language
 * without a CV of its own (`ownCv`) has only what its home page shows.
 */
export function textProblems(cv: Cv, text: HomeCvText, ownCv: boolean): string[] {
  const strays = (list: 'experience' | 'projects') =>
    Object.keys(text[list])
      .filter((id) => !cv[list].some((entry) => entry.id === id))
      .map((id) => `${list}.${id}: cv.ts has none with this id`);
  const labels = shortLabels(cv, ownCv);
  const listed = [...Object.keys(text.labels), ...text.kept];
  const { summary, workAuthorization, remoteNote }: Partial<CvText['identity']> = text.identity;
  return [
    ...Object.entries({ summary, workAuthorization, remoteNote }).flatMap(([key, sourced]) =>
      presenceProblems(`identity.${key}`, ownCv, sourced, NOT_SHOWN),
    ),
    ...cv.experience.flatMap((role) => {
      const { id } = role;
      const path = `experience.${id}`;
      if (!Object.hasOwn(text.experience, id)) return [`${path}: missing`];
      const shown = ownCv ? role.bullets : homeBullets(role);
      return countProblems(`${path}.bullets`, shown.length, text.experience[id]!.bullets);
    }),
    ...strays('experience'),
    ...cv.projects.flatMap((project) => {
      const path = `projects.${project.id}`;
      if (!Object.hasOwn(text.projects, project.id)) return [`${path}: missing`];
      const { status, built, cvBullets = [] }: Partial<CvText['projects'][string]> = text.projects[project.id]!;
      return [
        ...presenceProblems(`${path}.status`, project.status !== undefined, status, 'the project has none in cv.ts'),
        ...presenceProblems(`${path}.built`, !isWork(cv, project), built, "no page shows a work project's"),
        ...countProblems(`${path}.cvBullets`, ownCv ? project.cvBullets.length : 0, cvBullets),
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
      if (!labels.has(label)) {
        return [`labels.${label}: ${shortLabels(cv, true).has(label) ? NOT_SHOWN : 'no short label of cv.ts'}`];
      }
      const times = listed.filter((other) => other === label).length;
      return times === 1 ? [] : [`labels.${label}: listed ${times} times in labels and kept together`];
    }),
  ];
}

/**
 * Stops at a text that doesn't fit the data, by the name of its file: English never stands in for what is missing. Whether
 * the language has a CV of its own (`ownCv`) comes from the list of languages wherever a page is built from the text.
 */
export function checkText(cv: Cv, text: HomeCvText, ownCv: boolean, file: string): void {
  const problems = textProblems(cv, text, ownCv);
  if (problems.length > 0) throw new Error(`${file} doesn't fit cv.ts:\n${problems.join('\n')}`);
}

/** Every sentence a language's text holds, by its path, with the English one the data has now. */
export function sourcedOf(cv: Cv, text: HomeCvText): { path: string; english: string; sourced: Sourced }[] {
  const pair = (path: string, english: string | undefined, sourced: Sourced | undefined) =>
    english === undefined || sourced === undefined ? [] : [{ path, english, sourced }];
  const pairs = (path: string, english: string[], sourced: Sourced[]) =>
    english.flatMap((sentence, at) => pair(`${path}[${at}]`, sentence, sourced[at]));
  const { identity } = cv;
  const ownIdentity: Partial<CvText['identity']> = text.identity;
  return [
    ...pair('identity.role', identity.role, ownIdentity.role),
    ...pair('identity.headline', identity.headline, ownIdentity.headline),
    ...pair('identity.summary', identity.summary, ownIdentity.summary),
    ...pair('identity.workAuthorization', identity.workAuthorization, ownIdentity.workAuthorization),
    ...pair('identity.remoteNote', identity.location.remoteNote, ownIdentity.remoteNote),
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
      const own: Partial<CvText['projects'][string]> | undefined = text.projects[project.id];
      if (own === undefined) return [];
      return [
        ...pair(`${path}.role`, project.role, own.role),
        ...pair(`${path}.status`, project.status, own.status),
        ...pair(`${path}.product`, project.product, own.product),
        ...pair(`${path}.built`, project.built, own.built),
        ...pairs(`${path}.cvBullets`, project.cvBullets, own.cvBullets ?? []),
      ];
    }),
  ];
}

/** The translations made from an English sentence that has changed since, each with what to do about it. */
export function staleSources(cv: Cv, text: HomeCvText): string[] {
  return sourcedOf(cv, text)
    .filter(({ english, sourced }) => sourced.from !== english)
    .map(
      ({ path, english, sourced }) =>
        `${path}: made from "${sourced.from}"; the English is now "${english}". ` +
        'Read the translation again, then copy the new English into `from`.',
    );
}

/** Whether a text has what a CV page shows, by its first sentence of that kind. */
const isCvText = (text: HomeCvText): text is CvText => 'summary' in text.identity;

/**
 * The CV in another language, or the home page's part of it from a text that holds no more. It goes by what the text holds;
 * that a language has the right kind is `checkText`'s to say.
 */
export function localizeCv(cv: Cv, text: CvText): LocalCv;
export function localizeCv(cv: Cv, text: HomeCvText): HomeCv;
export function localizeCv(cv: Cv, text: HomeCvText): HomeCv {
  checkText(cv, text, isCvText(text), 'A translation');
  const shown = homePart(shownCv(cv));
  // A label that isn't translated is on the text's list of those that stay: textProblems has seen to that.
  const label = (english: string) => (Object.hasOwn(text.labels, english) ? text.labels[english]! : english);
  const { name, location } = shown.identity;
  const home: HomeCv = {
    identity: {
      ...shown.identity,
      name: label(name),
      role: text.identity.role.text,
      headline: text.identity.headline.text,
      location: { ...location, city: label(location.city) },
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
  if (!isCvText(text)) return home;
  const { summary, workAuthorization, remoteNote } = text.identity;
  const whole: LocalCv = {
    ...home,
    identity: {
      ...home.identity,
      summary: summary.text,
      workAuthorization: workAuthorization.text,
      location: { ...home.identity.location, country: label(cv.identity.location.country), remoteNote: remoteNote.text },
    },
    projects: home.projects.map((project) => ({
      ...project,
      cvBullets: text.projects[project.id]!.cvBullets.map((bullet) => bullet.text),
    })),
  };
  return whole;
}

// All of this runs when the module loads, so a text that doesn't fit the data fails the build, whichever page is built
// first. The list of languages says what each text has to hold: a CV page's text in a language without one passes the types.
for (const locale of LOCALES) {
  if (locale !== 'en') checkText(cv, CV_TEXTS[locale], ownsCv(locale), `cv.${locale}.ts`);
}
const CVS = Object.fromEntries(
  CV_LOCALES.map((locale) => [locale, locale === 'en' ? shownCv(cv) : localizeCv(cv, CV_TEXTS[locale])]),
) as Record<CvLocale, LocalCv>;
const HOMES = Object.fromEntries(
  LOCALES.map((locale) => [locale, ownsCv(locale) ? homePart(CVS[locale]) : localizeCv(cv, CV_TEXTS[locale])]),
) as Record<Locale, HomeCv>;

/** The CV data that a language's home page shows. The contact error page, the footer and the social card read it too. */
export function homeCvFor(locale: Locale): HomeCv {
  return HOMES[locale];
}

/** The CV data that a language's CV page shows. */
export function cvFor(locale: CvLocale): LocalCv {
  return CVS[locale];
}

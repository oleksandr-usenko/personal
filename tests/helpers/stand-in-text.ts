import type { CvText, Sourced } from '../../src/data/cv-text';
import type { Cv } from '../../src/data/schema';

const same = (sentence: string): Sourced => ({ from: sentence, text: sentence });

/**
 * A complete and correct translation of the CV data that says everything in English: what the checks of a real one are
 * tried on. It lists the sentences and the short labels itself, so it also tells when `cv-text.ts` forgets one.
 */
export function standInText(cv: Cv): CvText {
  const { name, role, headline, summary, workAuthorization, location } = cv.identity;
  const isWork = (project: Cv['projects'][number]) =>
    cv.experience.some((job) => project.role.endsWith(`, ${job.company}`));
  return {
    identity: {
      role: same(role),
      headline: same(headline),
      summary: same(summary),
      workAuthorization: same(workAuthorization),
      remoteNote: same(location.remoteNote),
    },
    experience: Object.fromEntries(
      cv.experience.map((job) => [
        job.id,
        { title: same(job.title), location: same(job.location), bullets: job.bullets.map(same) },
      ]),
    ),
    projects: Object.fromEntries(
      cv.projects.map((project) => [
        project.id,
        {
          role: same(project.role),
          ...(project.status === undefined ? {} : { status: same(project.status) }),
          product: same(project.product),
          ...(isWork(project) ? {} : { built: same(project.built) }),
          cvBullets: project.cvBullets.map(same),
        },
      ]),
    ),
    labels: {},
    kept: [
      ...new Set([
        name,
        location.city,
        location.country,
        ...cv.skillTags.map((tag) => tag.name),
        ...cv.skillGroups.flatMap((group) => [group.label, ...group.items]),
        ...cv.education.flatMap((entry) => [entry.degree, entry.institution]),
        ...cv.languages.flatMap((language) => [language.name, language.level]),
      ]),
    ],
  };
}

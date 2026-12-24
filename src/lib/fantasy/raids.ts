import type { Fantasy } from '../../data/fantasy-schema';
import type { Cv } from '../../data/schema';

/**
 * A project as a raid (site spec §7.4): its milestones are the bosses, in order, each down once the milestone is done.
 * `fact` is the milestone's label, always shown; `name` is the in-character name the fantasy data may give it.
 */
export interface Raid {
  id: string;
  name: string;
  /** The product's site. */
  url: string;
  bosses: { id: string; fact: string; name?: string; down: boolean }[];
  down: number;
  total: number;
  cleared: boolean;
  /** "Cleared", or how many bosses are down: "3/4 bosses". */
  status: string;
}

/** A line for each named boss whose project or milestone is no longer in the CV data. */
export function strayBosses(cv: Cv, fantasy: Fantasy): string[] {
  return fantasy.bosses.flatMap(({ milestone: key }) => {
    const [projectId, milestoneId] = key.split('/');
    const project = cv.projects.find(({ id }) => id === projectId);
    if (project === undefined) return [`boss ${key}: no project "${projectId}"`];
    if (project.milestones.some(({ id }) => id === milestoneId)) return [];
    return [`boss ${key}: no milestone "${milestoneId}" in project "${projectId}"`];
  });
}

/**
 * The raids, in the CV data's project order. Read off the milestones, so the boss count follows the data: a milestone
 * added later is one more boss, with its label alone until the fantasy data names it.
 */
export function raids(cv: Cv, fantasy: Fantasy): Raid[] {
  const names = new Map(fantasy.bosses.map((boss) => [boss.milestone, boss.name]));
  return cv.projects.map((project) => {
    const bosses = project.milestones.map((milestone) => {
      const name = names.get(`${project.id}/${milestone.id}`);
      return { id: milestone.id, fact: milestone.label, ...(name === undefined ? {} : { name }), down: milestone.done };
    });
    const down = bosses.filter((boss) => boss.down).length;
    const total = bosses.length;
    const cleared = down === total;
    return {
      id: project.id,
      name: project.name,
      url: project.url,
      bosses,
      down,
      total,
      cleared,
      status: cleared ? 'Cleared' : `${down}/${total} bosses`,
    };
  });
}

import type { FactRef, Fantasy } from '../../data/fantasy-schema';
import type { Cv } from '../../data/schema';
import { availabilityLine } from '../format';

// Fantasy copy restates CV facts in character, and each line cites the entry its fact comes from (site spec §4, §7.3).
// These resolve a citation to the entry's text and check that every number a line states is one of that entry's.

const show = (ref: FactRef) => JSON.stringify(ref);

function findRole(cv: Cv, ref: Extract<FactRef, { in: 'role' }>) {
  const role = cv.experience.find((entry) => entry.id === ref.id);
  if (role === undefined) throw new Error(`No role "${ref.id}" in the CV data, for the citation ${show(ref)}`);
  return role;
}

function findProject(cv: Cv, ref: Extract<FactRef, { in: 'project' }>) {
  const project = cv.projects.find((entry) => entry.id === ref.id);
  if (project === undefined) throw new Error(`No project "${ref.id}" in the CV data, for the citation ${show(ref)}`);
  return project;
}

/** The cited entry's text. Throws, naming the reference, when it doesn't resolve to exactly one entry. */
export function factText(cv: Cv, ref: FactRef): string {
  switch (ref.in) {
    case 'role': {
      const bullets = findRole(cv, ref).bullets.filter((bullet) => bullet.includes(ref.has));
      if (bullets.length === 0) throw new Error(`No bullet of role "${ref.id}" contains "${ref.has}"`);
      if (bullets.length > 1) {
        throw new Error(
          `${bullets.length} bullets of role "${ref.id}" contain "${ref.has}": cite a phrase only one of them has`,
        );
      }
      return bullets[0]!;
    }
    case 'project': {
      const project = findProject(cv, ref);
      return [
        project.product,
        project.built,
        project.outcome,
        ...(project.status === undefined ? [] : [project.status]),
        ...project.cvBullets,
        ...project.stack,
        ...project.milestones.map((milestone) => milestone.label),
      ].join('\n');
    }
    case 'skills': {
      const group = cv.skillGroups.find((entry) => entry.label === ref.label);
      if (group === undefined) {
        throw new Error(`No skill group "${ref.label}" in the CV data, for the citation ${show(ref)}`);
      }
      return group.items.join(', ');
    }
    case 'summary':
      return cv.identity.summary;
    case 'headline':
      return cv.identity.headline;
    case 'availability':
      return availabilityLine(cv);
  }
}

const startYear = (role: Cv['experience'][number]) => Number(role.start.slice(0, 4));

/**
 * An item's level (site spec §7.3): the start year of the role behind a fact. A work product's facts belong to its
 * employer's role, named at the end of the project's `role`; a side project, the summary, the headline, the
 * availability and the skills have no start year.
 */
export function factYear(cv: Cv, ref: FactRef): number | undefined {
  if (ref.in === 'role') return startYear(findRole(cv, ref));
  if (ref.in !== 'project') return undefined;
  const project = findProject(cv, ref);
  const employer = cv.experience.find((role) => project.role.endsWith(`, ${role.company}`));
  return employer === undefined ? undefined : startYear(employer);
}

/**
 * The number words the check reads, from two up. Not "one": ordinary prose uses it ("one of its modules"), and a check
 * that flags every "one" gets worked around rather than read.
 */
export const NUMBER_WORDS = [
  'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy',
  'eighty', 'ninety', 'hundred', 'thousand',
] as const;

// One pattern for both, so the numbers come out in the order the text has them.
const NUMBER = new RegExp(String.raw`\d+(?:\.\d+)?|\b(?:${NUMBER_WORDS.join('|')})\b`, 'gi');

/** Every number in `text`, in order: digits ("2.6", the "43" of "43s") and whole number words, lowercased. */
export function numbersIn(text: string): string[] {
  return [...text.matchAll(NUMBER)].map((match) => match[0].toLowerCase());
}

/**
 * The numbers `line` states that `cited` doesn't have. Tokens, not substrings: "8" is not in "18". A word matches only
 * the same word: "eight" is not "8".
 */
export function uncitedNumbers(line: string, cited: string): string[] {
  const have = new Set(numbersIn(cited));
  return numbersIn(line).filter((number) => !have.has(number));
}

/**
 * One line per citation that doesn't resolve and per number its cited entries lack, each naming its item. Checked: each
 * stat's cites, but not its number, which is the game's, each attribute's label and value against its cite, each boss's
 * name against its milestone's project (a boss whose milestone is gone is a problem of its own), and each achievement's
 * title and text against its cites together. A language level without a standing is a problem too.
 */
export function citationProblems(cv: Cv, fantasy: Fantasy): string[] {
  const check = (item: string, line: string, cites: FactRef[]): string[] => {
    const texts: string[] = [];
    const unresolved: string[] = [];
    for (const cite of cites) {
      try {
        texts.push(factText(cv, cite));
      } catch (error) {
        unresolved.push(`${item}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    // A line whose citation is broken has nothing to check its numbers against: the broken citation is the problem.
    if (unresolved.length > 0) return unresolved;
    const where = cites.length > 1 ? 'the entries it cites' : 'the entry it cites';
    return uncitedNumbers(line, texts.join('\n')).map((number) => `${item}: ${number} is not in ${where}`);
  };
  const checkBoss = (boss: Fantasy['bosses'][number]): string[] => {
    const [projectId = '', milestoneId = ''] = boss.milestone.split('/');
    const project = cv.projects.find((entry) => entry.id === projectId);
    if (project !== undefined && !project.milestones.some((milestone) => milestone.id === milestoneId)) {
      return [`boss ${boss.milestone}: no milestone "${milestoneId}" in project "${projectId}"`];
    }
    // A missing project is the citation's own problem, which the check reports.
    return check(`boss ${boss.milestone}`, boss.name, [{ in: 'project', id: projectId }]);
  };
  return [
    ...fantasy.gear.flatMap(({ slot, stats }) =>
      'all' in stats
        ? []
        : [stats.main, stats.secondary].flatMap((stat) => check(`gear ${slot}`, stat.name, stat.cites ?? [])),
    ),
    ...fantasy.attributes.flatMap((attribute) =>
      check(`attribute "${attribute.label}"`, `${attribute.label} ${attribute.value}`, [attribute.cite]),
    ),
    ...fantasy.bosses.flatMap(checkBoss),
    ...fantasy.achievements.flatMap((achievement) =>
      check(`achievement "${achievement.title}"`, `${achievement.title} ${achievement.text}`, achievement.cites),
    ),
    ...cv.languages
      .filter((language) => fantasy.standings[language.level] === undefined)
      .map((language) => `language "${language.name}": no standing for the level "${language.level}"`),
  ];
}

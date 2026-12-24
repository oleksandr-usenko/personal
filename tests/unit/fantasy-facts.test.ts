import { describe, expect, it } from 'vitest';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import type { FactRef } from '../../src/data/fantasy-schema';
import { citationProblems, factText, factYear, numbersIn, uncitedNumbers } from '../../src/lib/fantasy/facts';
import { availabilityLine } from '../../src/lib/format';

// Fantasy copy restates CV facts in character, so each line cites the entry its fact comes from, and every number in it
// must be a number of that entry (site spec §4, §7.3). This is the check that keeps the two from drifting apart.

const ctaima = cv.experience.find((role) => role.id === 'ctaima')!;
const acteamo = cv.projects.find((project) => project.id === 'acteamo')!;

describe('the numbers check', () => {
  it('finds numbers as tokens', () => {
    expect(numbersIn('cut by 94% (43 s to 2.6 s), Vue 3')).toEqual(['94', '43', '2.6', '3']);
    expect(
      uncitedNumbers('reduces build time by 94% (43 s to 2.6 s)', 'Cut build time by 94% (43s to 2.6s) by migrating'),
    ).toEqual([]);
    expect(uncitedNumbers('a party of 8', 'teams of 5 to 18 engineers')).toEqual(['8']);
  });

  it('finds number words too', () => {
    expect(numbersIn('Led Two migrations, then 3 more over ten years, one at a time')).toEqual(['two', '3', 'ten']);
    expect(uncitedNumbers('a party of eight', 'Led a team of 8 engineers')).toEqual(['eight']);
    expect(uncitedNumbers('seven years at the helm', cv.identity.headline)).toEqual([]);
  });
});

describe('factText', () => {
  it('resolves each kind of citation', () => {
    expect(factText(cv, { in: 'role', id: 'ctaima', has: 'PagerDuty on-call rotation' })).toBe(
      ctaima.bullets.find((bullet) => bullet.startsWith('Conducted code reviews')),
    );
    const project = factText(cv, { in: 'project', id: 'acteamo' });
    expect(project).toContain(acteamo.outcome);
    expect(project).toContain('Build moved from Webpack to Vite');
    expect(factText(cv, { in: 'skills', label: 'Testing' })).toContain('Vitest');
    expect(factText(cv, { in: 'summary' })).toBe(cv.identity.summary);
    expect(factText(cv, { in: 'headline' })).toBe(cv.identity.headline);
    expect(factText(cv, { in: 'availability' })).toBe(availabilityLine(cv));
  });

  it('refuses a citation that picks no bullet, or more than one', () => {
    expect(() => factText(cv, { in: 'role', id: 'ctaima', has: 'no such phrase' })).toThrow(/no such phrase/);
    expect(() => factText(cv, { in: 'role', id: 'ctaima', has: 'and' })).toThrow(/"and"/);
    expect(() => factText(cv, { in: 'role', id: 'nowhere', has: 'Led' })).toThrow(/nowhere/);
    expect(() => factText(cv, { in: 'project', id: 'nowhere' })).toThrow(/nowhere/);
    expect(() => factText(cv, { in: 'skills', label: 'Nowhere' })).toThrow(/Nowhere/);
  });
});

describe('factYear', () => {
  it('dates an item by the role behind its first fact', () => {
    const year = (ref: FactRef) => factYear(cv, ref);
    expect(year({ in: 'role', id: 'ctaima', has: 'PagerDuty' })).toBe(2025);
    expect(year({ in: 'role', id: 'datacave', has: 'Mentored' })).toBe(2018);
    expect(year({ in: 'role', id: 'cleveroad', has: 'Led a team' })).toBe(2018);
    expect(year({ in: 'project', id: 'acteamo' })).toBe(2018);
    expect(year({ in: 'project', id: 'twind' })).toBe(2025);
    expect(year({ in: 'project', id: 'apunterra' })).toBeUndefined();
    expect(year({ in: 'summary' })).toBeUndefined();
    expect(year({ in: 'headline' })).toBeUndefined();
    expect(year({ in: 'availability' })).toBeUndefined();
    expect(year({ in: 'skills', label: 'Testing' })).toBeUndefined();
  });
});

describe('citationProblems', () => {
  it('finds no problem in the data', () => {
    expect(citationProblems(cv, fantasy)).toEqual([]);
  });

  it("reports a number its entry doesn't have", () => {
    const copy = structuredClone(fantasy);
    const buildTime = copy.attributes.find((attribute) => attribute.label === 'Build time')!;
    buildTime.value = buildTime.value.replace('94%', '95%');
    expect(citationProblems(cv, copy)).toEqual(['attribute "Build time": 95 is not in the entry it cites']);
  });

  it("leaves a stat's number to the game", () => {
    const copy = structuredClone(fantasy);
    const stats = copy.gear.find((item) => item.slot === 'ring-2')!.stats;
    if ('main' in stats) stats.main.value = 9001;
    expect(copy).not.toEqual(fantasy);
    expect(citationProblems(cv, copy)).toEqual([]);
  });

  it('reports a citation that no longer resolves', () => {
    const copy = structuredClone(fantasy);
    const stats = copy.gear.find((item) => item.slot === 'head')!.stats;
    if ('main' in stats) stats.main.cites = [{ in: 'role', id: 'ctaima', has: 'a bullet since reworded' }];
    const reworded = citationProblems(cv, copy);
    expect(reworded).toHaveLength(1);
    expect(reworded[0]).toMatch(/^gear head: .*a bullet since reworded/);

    const withoutActeamo = { ...cv, projects: cv.projects.filter((project) => project.id !== 'acteamo') };
    const removed = citationProblems(withoutActeamo, fantasy);
    expect(removed.map((problem) => problem.slice(0, problem.indexOf(':')))).toEqual([
      // Both stats of each: Architecture or Engineering, and Performance.
      ...['gear ring-2', 'gear ring-2'],
      ...['gear main-hand', 'gear main-hand'],
      'attribute "Build time"',
      'boss acteamo/angularjs-to-vue-2',
      'boss acteamo/vue-2-to-vue-3',
      'boss acteamo/webpack-to-vite',
    ]);
    for (const problem of removed) expect(problem).toContain('acteamo');
  });

  it('reports a boss without its milestone', () => {
    const copy = structuredClone(fantasy);
    copy.bosses.push({ milestone: 'apunterra/no-such', name: 'The Phantom' });
    expect(citationProblems(cv, copy)).toEqual(['boss apunterra/no-such: no milestone "no-such" in project "apunterra"']);
  });

  it("reports a number a boss's project or an achievement's entry doesn't have", () => {
    const copy = structuredClone(fantasy);
    const polyglot = copy.bosses.find((boss) => boss.milestone === 'lessonberg/four-languages')!;
    polyglot.name = polyglot.name.replace(/four/i, 'Five');
    const party = copy.achievements.find((achievement) => achievement.title === 'Led a Party of 8')!;
    party.text = party.text.replace('8', '9');
    expect(citationProblems(cv, copy)).toEqual([
      'boss lessonberg/four-languages: five is not in the entry it cites',
      'achievement "Led a Party of 8": 9 is not in the entry it cites',
    ]);
  });

  it('reports a language without a standing', () => {
    const languages = cv.languages.map((language) =>
      language.name === 'Spanish' ? { ...language, level: 'A2' } : language,
    );
    expect(citationProblems({ ...cv, languages }, fantasy)).toEqual([
      'language "Spanish": no standing for the level "A2"',
    ]);
  });
});

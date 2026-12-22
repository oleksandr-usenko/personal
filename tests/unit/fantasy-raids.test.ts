import { describe, expect, it } from 'vitest';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import { raids } from '../../src/lib/fantasy/raids';
import { reputation } from '../../src/lib/fantasy/sheet';

// The raids tab reads its raids off the CV data's projects and their milestones (site spec §7.4): a boss is a
// milestone, down when the milestone is done, so the count follows the data. The fantasy data only names bosses.

/** A copy of the CV data whose Apunterra has a fifth milestone. */
function withFifthMilestone(allDone: boolean) {
  const copy = structuredClone(cv);
  const apunterra = copy.projects.find((project) => project.id === 'apunterra')!;
  apunterra.milestones.push({ id: 'warehouse', label: 'Warehouse management', done: true });
  if (allDone) for (const milestone of apunterra.milestones) milestone.done = true;
  return copy;
}

describe('raids', () => {
  it('reads raids off the milestones', () => {
    const list = raids(cv, fantasy);
    expect(list.map((raid) => raid.name)).toEqual(['Apunterra', 'Lessonberg', 'Twind', 'Acteamo']);

    const [apunterra, ...others] = list;
    expect(apunterra).toMatchObject({ id: 'apunterra', down: 3, total: 4, cleared: false, status: '3/4 bosses' });
    expect(apunterra!.bosses.map((boss) => boss.down)).toEqual([true, true, true, false]);
    for (const raid of others) {
      expect(raid.cleared, raid.name).toBe(true);
      expect(raid.status, raid.name).toBe('Cleared');
      expect(raid.down, raid.name).toBe(raid.total);
    }
  });

  it("gives each raid its product's address", () => {
    expect(raids(cv, fantasy).map((raid) => [raid.name, raid.url])).toEqual(
      cv.projects.map((project) => [project.name, project.url]),
    );
  });

  it('follows the boss count', () => {
    const apunterra = (data: typeof cv) => raids(data, fantasy).find((raid) => raid.id === 'apunterra')!;
    expect(apunterra(withFifthMilestone(false))).toMatchObject({ down: 4, total: 5, cleared: false, status: '4/5 bosses' });
    expect(apunterra(withFifthMilestone(true))).toMatchObject({ down: 5, total: 5, cleared: true, status: 'Cleared' });
  });

  it('names a boss only from the data', () => {
    const named = new Map(fantasy.bosses.map((boss) => [boss.milestone, boss.name]));
    for (const raid of raids(cv, fantasy)) {
      const project = cv.projects.find((entry) => entry.id === raid.id)!;
      expect(raid.bosses.map((boss) => boss.id)).toEqual(project.milestones.map((milestone) => milestone.id));
      expect(raid.bosses.map((boss) => boss.fact)).toEqual(project.milestones.map((milestone) => milestone.label));
      for (const boss of raid.bosses) {
        const key = `${raid.id}/${boss.id}`;
        if (named.has(key)) expect(boss.name, key).toBe(named.get(key));
        else expect(boss, key).not.toHaveProperty('name');
      }
    }

    // A milestone added later may come without a name: its boss then has its label alone.
    const unnamed = { ...fantasy, bosses: fantasy.bosses.filter((boss) => boss.milestone !== 'twind/module') };
    const twind = raids(cv, unnamed).find((raid) => raid.id === 'twind')!;
    expect(twind.bosses.find((boss) => boss.id === 'module')).toEqual({
      id: 'module',
      fact: 'Inspections and Incidents module',
      down: true,
    });
    expect(twind.bosses.find((boss) => boss.id === 'module-adr')).toHaveProperty('name');
  });
});

describe('reputation', () => {
  it('ranks each language', () => {
    expect(reputation(cv, fantasy)).toEqual([
      { language: 'English', level: 'C1', standing: 'Revered', rank: 7 },
      { language: 'Spanish', level: 'B1', standing: 'Honored', rank: 6 },
      { language: 'Ukrainian', level: 'Native', standing: 'Exalted', rank: 8 },
      { language: 'Russian', level: 'Native', standing: 'Exalted', rank: 8 },
    ]);
  });
});

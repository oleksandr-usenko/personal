import { describe, expect, it } from 'vitest';
import { cv } from '../../src/data/cv';
import { fantasy } from '../../src/data/fantasy';
import { raids, strayBosses } from '../../src/lib/fantasy/raids';

// The raids tab reads its raids off the CV data's projects and their milestones (site spec §7.4): a boss is a
// milestone, down when the milestone is done, so the count follows the data. The fantasy data only names bosses.

/** A copy of the CV data whose Apunterra has a fifth milestone, done or not. */
function withFifthMilestone(done: boolean) {
  const copy = structuredClone(cv);
  const apunterra = copy.projects.find((project) => project.id === 'apunterra')!;
  apunterra.milestones.push({ id: 'warehouse', label: 'Warehouse management', done });
  return copy;
}

describe('raids', () => {
  it('reads raids off the milestones', () => {
    const list = raids(cv, fantasy);
    expect(list.map((raid) => raid.name)).toEqual(['Apunterra', 'Lessonberg', 'Twind', 'Acteamo']);

    expect(list[0]).toMatchObject({ id: 'apunterra', down: 4, total: 4 });
    for (const raid of list) {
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
    const unfinished = apunterra(withFifthMilestone(false));
    expect(unfinished).toMatchObject({ down: 4, total: 5, cleared: false, status: '4/5 bosses' });
    expect(unfinished.bosses.map((boss) => boss.down)).toEqual([true, true, true, true, false]);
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

describe('strayBosses', () => {
  it('finds a milestone for every named boss', () => {
    expect(strayBosses(cv, fantasy)).toEqual([]);
  });

  it('reports a boss whose milestone is gone', () => {
    const [first, ...rest] = fantasy.bosses;
    const renamed = { ...fantasy, bosses: [{ ...first!, milestone: 'apunterra/no-such' }, ...rest] };
    expect(strayBosses(cv, renamed)).toEqual([
      'boss apunterra/no-such: no milestone "no-such" in project "apunterra"',
    ]);
  });

  it('reports every boss of a project that is gone', () => {
    const without = { ...cv, projects: cv.projects.filter((project) => project.id !== 'acteamo') };
    expect(strayBosses(without, fantasy)).toEqual([
      'boss acteamo/angularjs-to-vue-2: no project "acteamo"',
      'boss acteamo/vue-2-to-vue-3: no project "acteamo"',
      'boss acteamo/webpack-to-vite: no project "acteamo"',
    ]);
  });
});

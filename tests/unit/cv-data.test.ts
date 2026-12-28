import { describe, expect, it } from 'vitest';
import { cvSchema } from '../../src/data/schema';
import { cv } from '../../src/data/cv';
import { outsideLatin } from '../helpers/latin';
import { PHONE_PATTERN } from '../helpers/phone';

describe('cv data', () => {
  it('parses', () => expect(cvSchema.parse(cv)).toEqual(cv));
  it('rejects a phone field', () => {
    const withPhone = { ...cv, identity: { ...cv.identity, phone: 'x' } };
    expect(cvSchema.safeParse(withPhone).success).toBe(false);
  });
  it('contains nothing that looks like a phone number', () => {
    expect(JSON.stringify(cv)).not.toMatch(PHONE_PATTERN);
  });
  it('lists experience newest first', () => {
    expect(cv.experience.map((e) => e.company)).toEqual(['Apunterra', 'CTAIMA', 'Datacave AG', 'Cleveroad', 'Computools']);
    // "present" sorts after any year.
    const ends = cv.experience.map((e) => e.end);
    expect(ends).toEqual([...ends].sort().reverse());
  });
  it("says that a role on a product of his own is not a job, and tells that product's story once", () => {
    const own = cv.experience.filter((e) => e.project !== undefined);
    expect(own.map((e) => [e.project, e.company, e.title])).toEqual([
      ['apunterra', 'Apunterra', 'Sole owner and developer, own product'],
    ]);
    for (const role of own) {
      const product = cv.projects.find((p) => p.id === role.project)!;
      expect(product.name).toBe(role.company);
      expect(product.role).toMatch(/, side project$/);
      // The role has the bullets, so the CV's Portfolio doesn't list the product again.
      expect(role.bullets.length).toBeGreaterThan(0);
      expect(product.showOnCv).toBe(false);
    }
  });
  it('leaves no bullets for the CV on a project that the CV does not list', () => {
    for (const project of cv.projects) expect(project.cvBullets.length > 0, project.id).toBe(project.showOnCv);
  });
  it('leads with React in the stack line and the summary, whose ten years are of frontend work', () => {
    expect(cv.identity.stackLine).toBe('React, React Native, TypeScript');
    // The ten years are of frontend work. Beside them, a list of frameworks would read as ten years of each.
    expect(cv.identity.summary).toContain('10+ years in frontend.');
    expect(cv.identity.summary).not.toMatch(/years[^.]*\bReact\b/);
    // It stands right after a module built in a job, so it says whose product it is.
    expect(cv.identity.summary).toContain('a booking product of my own');
  });
  it('has unique ids', () => {
    const ids = [...cv.experience, ...cv.projects].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('makes no traction claims for Lessonberg', () => {
    const lb = cv.projects.find((p) => p.id === 'lessonberg')!;
    expect(JSON.stringify(lb)).not.toMatch(/\busers?\b|used by|tutors use|customers?/i);
  });
  it("gives a work project the title held at that company, as the CV words it", () => {
    const work = cv.projects.filter((p) => !p.role.endsWith(', side project'));
    expect(work.length).toBeGreaterThan(0);
    for (const project of work) {
      const job = cv.experience.find((e) => project.role.endsWith(`, ${e.company}`));
      expect(job, `${project.id}'s role names no company from the experience`).toBeDefined();
      expect(project.role.slice(0, -`, ${job!.company}`.length).toLowerCase()).toBe(job!.title.toLowerCase());
    }
  });
  it('calls Oleksandr the sole owner and developer of both side projects', () => {
    const own = cv.projects.filter((p) => p.role.endsWith(', side project'));
    expect(own.map((p) => [p.id, p.role])).toEqual([
      ['apunterra', 'Sole owner and developer, side project'],
      ['lessonberg', 'Sole owner and developer, side project'],
    ]);
  });
  it('lists the skill tags by depth: core, strong, working', () => {
    const byTier = (tier: string) => cv.skillTags.filter((tag) => tag.tier === tier).map((tag) => tag.name);
    expect(byTier('core')).toContain('AI-assisted development');
    expect(byTier('core')).toContain('Vue 3');
    expect(byTier('strong')).toContain('React Native');
    expect(byTier('working')).toContain('Nuxt');
    expect(cv.skillTags.map((tag) => tag.name)).toEqual([...byTier('core'), ...byTier('strong'), ...byTier('working')]);
  });
  it('backs the Nuxt tag in the CV skills list', () => {
    expect(cv.skillGroups.find((group) => group.label === 'Frameworks & State')?.items).toContain('Nuxt');
  });
  it('gives a status line to side projects only', () => {
    for (const project of cv.projects) {
      if (project.role.endsWith(', side project')) expect(project.status, project.id).toBeDefined();
      else expect(project.status, project.id).toBeUndefined();
    }
  });
  it('uses only characters the fonts can draw', () => {
    expect(outsideLatin(JSON.stringify(cv))).toEqual([]);
  });
  it('names every project after its product, and links to it', () => {
    expect(cv.projects.map((p) => p.name)).toEqual(['Apunterra', 'Lessonberg', 'Twind', 'Acteamo']);
    for (const project of cv.projects) expect(project.url, project.id).toMatch(/^https:\/\//);
  });
  it('puts Apunterra and Lessonberg first', () => {
    expect(cv.projects.slice(0, 2).map((p) => p.id)).toEqual(['apunterra', 'lessonberg']);
  });
  it('gives every project its milestones, in order', () => {
    expect(Object.fromEntries(cv.projects.map((p) => [p.id, p.milestones.map((m) => m.id)]))).toEqual({
      apunterra: ['web-portal', 'go-backend', 'mobile-app', 'public-launch'],
      lessonberg: ['app-and-api', 'four-languages', 'live'],
      acteamo: ['angularjs-to-vue-2', 'vue-2-to-vue-3', 'webpack-to-vite'],
      twind: ['module-adr', 'module', 'bundle-and-lcp'],
    });
  });
  it("has every milestone done, Apunterra's public launch included", () => {
    const undone = cv.projects.flatMap((p) => p.milestones.filter((m) => !m.done).map((m) => `${p.id}/${m.id}`));
    expect(undone).toEqual([]);
  });
  it('calls a side project live once its launch is done', () => {
    // The launch alone, not every milestone: a live product may get new ones that are still to do (site spec §7.4).
    const launches = { apunterra: 'public-launch', lessonberg: 'live' };
    expect(cv.projects.filter((p) => p.status !== undefined).map((p) => p.id)).toEqual(Object.keys(launches));
    for (const [id, milestone] of Object.entries(launches)) {
      const project = cv.projects.find((p) => p.id === id)!;
      const launch = project.milestones.find((m) => m.id === milestone)!;
      expect(/^Live\b/.test(project.status!), `${id}: ${project.status}`).toBe(launch.done);
    }
  });
  it('keeps milestone ids unique within a project', () => {
    for (const project of cv.projects) {
      const ids = project.milestones.map((m) => m.id);
      expect(new Set(ids).size, project.id).toBe(ids.length);
    }
  });
});

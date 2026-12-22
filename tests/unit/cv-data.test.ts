import { describe, expect, it } from 'vitest';
import { cvSchema } from '../../src/data/schema';
import { cv } from '../../src/data/cv';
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
    expect(cv.experience.map((e) => e.company)).toEqual(['CTAIMA', 'Datacave AG', 'Cleveroad', 'Computools']);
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
    // The latin subset's unicode-range, as the Fonts API declares it for every family the site loads. A character
    // outside it (an arrow, say) is drawn in the fallback font: Arial on Windows, whatever the CI runner has on Linux.
    const LATIN: [number, number][] = [
      [0x0000, 0x00ff], [0x0131, 0x0131], [0x0152, 0x0153], [0x02bb, 0x02bc], [0x02c6, 0x02c6], [0x02da, 0x02da],
      [0x02dc, 0x02dc], [0x0304, 0x0304], [0x0308, 0x0308], [0x0329, 0x0329], [0x2000, 0x206f], [0x20ac, 0x20ac],
      [0x2122, 0x2122], [0x2191, 0x2191], [0x2193, 0x2193], [0x2212, 0x2212], [0x2215, 0x2215], [0xfeff, 0xfeff],
      [0xfffd, 0xfffd],
    ];
    const outside = [...new Set(JSON.stringify(cv))].filter(
      (ch) => !LATIN.some(([from, to]) => ch.codePointAt(0)! >= from && ch.codePointAt(0)! <= to),
    );
    expect(outside).toEqual([]);
  });
  it('names every project after its product, and links to it', () => {
    expect(cv.projects.map((p) => p.name)).toEqual(['Apunterra', 'Lessonberg', 'Twind', 'Acteamo']);
    for (const project of cv.projects) expect(project.url, project.id).toMatch(/^https:\/\//);
  });
  it('puts Apunterra and Lessonberg first', () => {
    expect(cv.projects.slice(0, 2).map((p) => p.id)).toEqual(['apunterra', 'lessonberg']);
  });
});

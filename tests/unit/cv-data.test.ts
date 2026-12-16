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
    const ids = [...cv.experience, ...cv.projects, ...cv.proofs].map((x) => x.id);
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
  it('puts Apunterra and Lessonberg first', () => {
    expect(cv.projects.slice(0, 2).map((p) => p.id)).toEqual(['apunterra', 'lessonberg']);
  });
});

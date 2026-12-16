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
  it('puts Apunterra and Lessonberg first', () => {
    expect(cv.projects.slice(0, 2).map((p) => p.id)).toEqual(['apunterra', 'lessonberg']);
  });
});

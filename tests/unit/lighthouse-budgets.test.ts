import { describe, expect, it } from 'vitest';
import lighthouse from '../../lighthouserc.json';

const { collect, assert } = lighthouse.ci;
const assertions: Record<string, [string, Record<string, unknown>]> = assert.assertions as never;

describe('the Lighthouse budgets', () => {
  it('cover the home page and the CV', () => {
    expect(collect.url).toEqual(['http://localhost/', 'http://localhost/cv']);
  });

  it('hold every category at 0.95 or more', () => {
    for (const category of ['performance', 'accessibility', 'best-practices', 'seo']) {
      expect(assertions[`categories:${category}`]).toEqual(['error', { minScore: 0.95 }]);
    }
  });

  it('hold LCP at 1.5 s and CLS at 0.05', () => {
    expect(assertions['largest-contentful-paint']?.[1].maxNumericValue).toBe(1500);
    expect(assertions['cumulative-layout-shift']?.[1].maxNumericValue).toBe(0.05);
  });

  it('judge the worst of the runs, not the best', () => {
    // LHCI's default checks a metric against its best run, so a shift that hits every other visit still passes.
    expect(assertions['largest-contentful-paint']?.[1].aggregationMethod).toBe('pessimistic');
    expect(assertions['cumulative-layout-shift']?.[1].aggregationMethod).toBe('pessimistic');
  });
});

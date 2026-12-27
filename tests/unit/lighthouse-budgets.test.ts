import { describe, expect, it } from 'vitest';
import main from '../../lighthouserc.json';
import fantasy from '../../lighthouserc.fantasy.json';
import pkg from '../../package.json';
import { INDEXED_PAGES, lighthouseUrl } from '../../scripts/build-pages';

const assertions: Record<string, [string, Record<string, unknown>]> = main.ci.assert.assertions as never;

describe('the Lighthouse budgets', () => {
  it('cover every home page and CV page, and the character sheet in a run of its own', () => {
    expect(main.ci.collect.url).toEqual(INDEXED_PAGES.map(lighthouseUrl));
    // /es/ and /uk/ have the slash because LHCI's server redirects /es to it, and Vercel doesn't. In ADR 3's forced
    // case that redirect alone takes a home page over its LCP budget; a CV page, asked for as visitors do, has room for it.
    expect(main.ci.collect.url).toEqual([
      'http://localhost/',
      'http://localhost/cv',
      'http://localhost/es/',
      'http://localhost/es/cv',
      'http://localhost/uk/',
    ]);
    // The two fantasy pages that hydrate React: the paper doll and the mounts.
    expect(fantasy.ci.collect.url).toEqual(['http://localhost/fantasy', 'http://localhost/fantasy/mounts']);
  });

  it('hold both runs to the same budgets', () => {
    expect(fantasy.ci.assert.assertions).toEqual(main.ci.assert.assertions);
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

  it('skip only the crawlability audit, and only on the character sheet', () => {
    // The sheet carries noindex on purpose (site spec §10), which is-crawlable fails by design.
    expect(fantasy.ci.collect.settings).toEqual({ skipAudits: ['is-crawlable'] });
    expect(main.ci.collect).not.toHaveProperty('settings');
  });

  it('keep the character sheet’s reports apart', () => {
    expect(fantasy.ci.upload.outputDir).toBe('.lighthouseci/reports/fantasy');
  });

  it('run both', () => {
    // The plain run reads lighthouserc.json, the second the character sheet's file.
    expect(pkg.scripts.lhci.split(' && ')).toEqual(['lhci autorun', 'lhci autorun --config=lighthouserc.fantasy.json']);
  });
});

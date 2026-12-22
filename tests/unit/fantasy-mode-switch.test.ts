import { describe, expect, it } from 'vitest';
import { type RevealSetup, runReveal } from '../../scripts/reveal-harness';
import { FANTASY_TABS } from '../../src/lib/fantasy/tabs';
import { arrivalFor, cameFrom, revealScript } from '../../src/lib/mode-switch';

// Which animation an arriving page plays (site spec §7.1): the haze between the modes, a quick crossfade between two
// tabs, nothing otherwise, and nothing when the page can't be sure where the visitor came from.
const TABS = FANTASY_TABS.map((tab) => tab.path);
const ORIGIN = 'https://oleksandr-usenko.com';

describe('arrivalFor', () => {
  it('labels a change of mode', () => {
    expect(arrivalFor('/fantasy', '/', TABS)).toBe('into-fantasy');
    expect(arrivalFor('/fantasy/raids', '/', TABS)).toBe('into-fantasy');
    expect(arrivalFor('/', '/fantasy', TABS)).toBe('into-formal');
    expect(arrivalFor('/', '/fantasy/raids', TABS)).toBe('into-formal');
    expect(arrivalFor('/', '/fantasy/sent', TABS)).toBe('into-formal');
  });

  it('crossfades only between two tab pages', () => {
    expect(arrivalFor('/fantasy/raids', '/fantasy', TABS)).toBe('fantasy-tab');
    expect(arrivalFor('/fantasy/sent', '/fantasy', TABS)).toBeNull();
    expect(arrivalFor('/fantasy', '/fantasy/sent', TABS)).toBeNull();
    expect(arrivalFor('/fantasy/error', '/fantasy/raids', TABS)).toBeNull();
  });

  it('plays nothing between formal pages or from nowhere', () => {
    expect(arrivalFor('/', '/cv', TABS)).toBeNull();
    // Another page that only starts with the same letters isn't fantasy mode.
    expect(arrivalFor('/', '/fantasyland', TABS)).toBeNull();
    expect(arrivalFor('/', null, TABS)).toBeNull();
    expect(arrivalFor('/fantasy', null, TABS)).toBeNull();
  });
});

describe('cameFrom', () => {
  const fresh = { origin: ORIGIN, navigationType: 'navigate', firstReveal: true };

  it('reads where the visitor came from off the activation', () => {
    const facts = { ...fresh, referrer: `${ORIGIN}/cv` };
    expect(cameFrom({ ...facts, activation: { from: { url: `${ORIGIN}/fantasy/raids?x=1#y` } } })).toBe('/fantasy/raids');
    // The browser has the answer, so the referrer never stands in for it.
    expect(cameFrom({ ...facts, activation: { from: { url: 'https://example.com/fantasy' } } })).toBeNull();
    expect(cameFrom({ ...facts, activation: { from: { url: null } } })).toBeNull();
    expect(cameFrom({ ...facts, activation: { from: null } })).toBeNull();
    expect(cameFrom({ ...facts, activation: null })).toBeNull();
  });

  it("falls back to the referrer only on a fresh navigation's first reveal", () => {
    const facts = { ...fresh, referrer: `${ORIGIN}/fantasy/raids?x=1` };
    expect(cameFrom(facts)).toBe('/fantasy/raids');
    expect(cameFrom({ ...facts, firstReveal: false })).toBeNull();
  });

  it('skips when only a stale referrer could tell', () => {
    const facts = { ...fresh, referrer: `${ORIGIN}/fantasy` };
    expect(cameFrom({ ...facts, navigationType: 'back_forward' })).toBeNull();
    expect(cameFrom({ ...facts, navigationType: 'reload' })).toBeNull();
    expect(cameFrom({ ...facts, navigationType: undefined })).toBeNull();
    expect(cameFrom({ ...facts, referrer: '' })).toBeNull();
    expect(cameFrom({ ...facts, referrer: 'https://example.com/fantasy' })).toBeNull();
  });
});

describe('revealScript', () => {
  const source = revealScript(TABS);
  const from = (path: string): Partial<RevealSetup> => ({ navigation: { activation: { from: { url: ORIGIN + path } } } });
  const reveal = (pathname: string, setup: Partial<RevealSetup>) =>
    runReveal(source, { pathname, origin: ORIGIN, referrer: '', ...setup });

  it('ships a script that labels, skips and marks', () => {
    // A skipped transition rejects `ready`, so every firing that skips handles that too: readyCaught equals skipped.
    const skippedOnce = { types: [], skipped: 1, readyCaught: 1, arrival: 'none' };

    expect(reveal('/fantasy', from('/')).fire(true)).toEqual({
      types: ['into-fantasy'],
      skipped: 0,
      readyCaught: 0,
      arrival: 'into-fantasy',
    });
    expect(reveal('/', from('/cv')).fire(true)).toEqual(skippedOnce);
    expect(reveal('/fantasy/sent', from('/fantasy')).fire(true)).toEqual(skippedOnce);

    // No transition to label or skip: a direct visit, reduced motion, or an old page that doesn't opt in.
    expect(reveal('/fantasy', from('/')).fire(false)).toEqual({ types: [], skipped: 0, readyCaught: 0, arrival: 'none' });

    // A browser without the Navigation API: the referrer tells on a page's first reveal, and never again.
    const formal = reveal('/', { referrer: `${ORIGIN}/fantasy`, navigationType: 'navigate' });
    expect(formal.fire(true)).toEqual({ types: ['into-formal'], skipped: 0, readyCaught: 0, arrival: 'into-formal' });
    expect(formal.fire(true)).toEqual(skippedOnce);
  });

  it('ships a script that can sit inline', () => {
    expect(source).not.toMatch(/import|export|<\/script/i);
    expect(source).toContain('typeof navigation');
    expect(Buffer.byteLength(source)).toBeLessThan(1500);
  });
});

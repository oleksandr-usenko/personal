import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type RevealSetup, runReveal } from '../../scripts/reveal-harness';
import { FANTASY_TABS } from '../../src/lib/fantasy/tabs';
import { HOME_PATHS as HOMES } from '../../src/lib/locales';
import { arrivalFor, cameFrom, revealScript } from '../../src/lib/mode-switch';

// Which animation an arriving page plays (site spec §7.1): the haze between the modes, a quick crossfade between two
// tabs, nothing otherwise, and nothing when the page can't be sure where the visitor came from.
const TABS = FANTASY_TABS.map((tab) => tab.path);
const ORIGIN = 'https://oleksandr-usenko.com';

describe('arrivalFor', () => {
  it('labels a change of mode', () => {
    expect(arrivalFor('/fantasy', '/', TABS, HOMES)).toBe('into-fantasy');
    expect(arrivalFor('/fantasy/raids', '/', TABS, HOMES)).toBe('into-fantasy');
    expect(arrivalFor('/', '/fantasy', TABS, HOMES)).toBe('into-formal');
    expect(arrivalFor('/', '/fantasy/raids', TABS, HOMES)).toBe('into-formal');
    expect(arrivalFor('/', '/fantasy/sent', TABS, HOMES)).toBe('into-formal');
  });

  it("labels it from and to every language's home page", () => {
    for (const home of ['/', '/es', '/uk']) {
      expect(arrivalFor('/fantasy', home, TABS, HOMES), home).toBe('into-fantasy');
      expect(arrivalFor(home, '/fantasy/raids', TABS, HOMES), home).toBe('into-formal');
    }
  });

  it('plays nothing between two home pages', () => {
    expect(arrivalFor('/es', '/', TABS, HOMES)).toBeNull();
    expect(arrivalFor('/', '/es', TABS, HOMES)).toBeNull();
    expect(arrivalFor('/uk', '/es', TABS, HOMES)).toBeNull();
  });

  it('crossfades only between two tab pages', () => {
    expect(arrivalFor('/fantasy/raids', '/fantasy', TABS, HOMES)).toBe('fantasy-tab');
    expect(arrivalFor('/fantasy/sent', '/fantasy', TABS, HOMES)).toBeNull();
    expect(arrivalFor('/fantasy', '/fantasy/sent', TABS, HOMES)).toBeNull();
    expect(arrivalFor('/fantasy/error', '/fantasy/raids', TABS, HOMES)).toBeNull();
  });

  it('plays the haze only between a home page and fantasy mode', () => {
    // No other formal page opts in to the transition, so there is nothing to play there.
    for (const formal of ['/cv', '/es/cv', '/contact/sent', '/es/contact/sent', '/uk/contact/sent', '/no-such-page']) {
      expect(arrivalFor(formal, '/fantasy', TABS, HOMES), `/fantasy to ${formal}`).toBeNull();
      expect(arrivalFor('/fantasy', formal, TABS, HOMES), `${formal} to /fantasy`).toBeNull();
    }
  });

  it('plays nothing between formal pages or from nowhere', () => {
    expect(arrivalFor('/', '/cv', TABS, HOMES)).toBeNull();
    // Another page that only starts with the same letters isn't fantasy mode.
    expect(arrivalFor('/', '/fantasyland', TABS, HOMES)).toBeNull();
    expect(arrivalFor('/', null, TABS, HOMES)).toBeNull();
    expect(arrivalFor('/fantasy', null, TABS, HOMES)).toBeNull();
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

/** A home page's copy of the script, and a fantasy page's, which holds the haze on a first arrival. */
const HOME = revealScript(TABS, HOMES);
const FANTASY = revealScript(TABS, HOMES, { hold: true });
const from = (path: string): Partial<RevealSetup> => ({ navigation: { activation: { from: { url: ORIGIN + path } } } });
const revealOf = (source: string) => (pathname: string, setup: Partial<RevealSetup>) =>
  runReveal(source, { pathname, origin: ORIGIN, referrer: '', ...setup });

describe.each([
  { copy: "a home page's copy", source: HOME },
  { copy: "a fantasy page's copy", source: FANTASY },
])('revealScript, $copy', ({ source }) => {
  const reveal = revealOf(source);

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
    // Both home pages opt in to the transition, so between the two there is one to skip.
    expect(reveal('/es', from('/')).fire(true)).toEqual(skippedOnce);
    expect(reveal('/', from('/es')).fire(true)).toEqual(skippedOnce);
    expect(reveal('/es', from('/fantasy')).fire(true).arrival).toBe('into-formal');

    // No transition to label or skip: a direct visit, reduced motion, or an old page that doesn't opt in.
    expect(reveal('/fantasy', from('/')).fire(false)).toEqual({ types: [], skipped: 0, readyCaught: 0, arrival: 'none' });

    // A browser without the Navigation API: the referrer tells on a page's first reveal, and never again.
    const formal = reveal('/', { referrer: `${ORIGIN}/fantasy`, navigationType: 'navigate' });
    expect(formal.fire(true)).toEqual({ types: ['into-formal'], skipped: 0, readyCaught: 0, arrival: 'into-formal' });
    expect(formal.fire(true)).toEqual(skippedOnce);
  });

  it('plays nothing between two home pages when only the referrer tells', () => {
    for (const [here, before] of [
      ['/es', '/'],
      ['/', '/es'],
    ] as const) {
      const page = reveal(here, { referrer: ORIGIN + before, navigationType: 'navigate' });
      expect(page.fire(true), `${before} to ${here}`).toEqual({ types: [], skipped: 1, readyCaught: 1, arrival: 'none' });
    }
  });

  it('ships a script that skips, on leaving, what the next page would not play', () => {
    const to = (path: string) => ({ entry: { url: ORIGIN + path } });
    const skippedOnce = { skipped: 1, readyCaught: 1 };
    const untouched = { skipped: 0, readyCaught: 0 };

    const formal = reveal('/', {});
    expect(formal.leave(true, to('/cv'))).toEqual(skippedOnce);
    expect(formal.leave(true, to('/contact/sent'))).toEqual(skippedOnce);
    expect(formal.leave(true, to('/es'))).toEqual(skippedOnce);
    expect(formal.leave(true, to('/fantasy#guild-invite'))).toEqual(untouched);

    const spanish = reveal('/es', {});
    expect(spanish.leave(true, to('/'))).toEqual(skippedOnce);
    expect(spanish.leave(true, to('/es/cv'))).toEqual(skippedOnce);
    expect(spanish.leave(true, to('/fantasy'))).toEqual(untouched);

    const sheet = reveal('/fantasy', {});
    expect(sheet.leave(true, to('/cv'))).toEqual(skippedOnce);
    expect(sheet.leave(true, to('/fantasy/sent'))).toEqual(skippedOnce);
    expect(sheet.leave(true, to('/'))).toEqual(untouched);
    expect(sheet.leave(true, to('/es'))).toEqual(untouched);
    expect(sheet.leave(true, to('/fantasy/raids'))).toEqual(untouched);

    // Where the visitor goes is unknown: the next page decides alone, as in a browser whose event doesn't say.
    expect(formal.leave(true, { entry: { url: null } })).toEqual(untouched);
    expect(formal.leave(true, null)).toEqual(untouched);
    expect(formal.leave(true)).toEqual(untouched);

    // No transition to skip: a reload, reduced motion, another site.
    expect(formal.leave(false, to('/cv'))).toEqual(untouched);
    expect(formal.leave(false, null)).toEqual(untouched);
  });
});

describe('revealScript', () => {
  const reveal = revealOf(FANTASY);
  const fresh = { navigationType: 'navigate' };

  it('holds the haze on a first arrival into fantasy, until the sheet has painted', () => {
    for (const told of [from('/'), from('/es'), { referrer: `${ORIGIN}/` }]) {
      const sheet = reveal('/fantasy', { ...fresh, ...told });
      expect(sheet.held()).toBe(false);
      expect(sheet.fire(true).arrival).toBe('into-fantasy');
      expect(sheet.held()).toBe(true);
      // A background alone isn't the sheet.
      sheet.paint('first-paint');
      expect(sheet.held()).toBe(true);
      sheet.paint('first-contentful-paint');
      expect(sheet.held()).toBe(false);
    }
  });

  it('lets go of the hold after 600 ms', () => {
    const sheet = reveal('/fantasy/raids', { ...fresh, ...from('/') });
    sheet.fire(true);
    sheet.pass(599);
    expect(sheet.held()).toBe(true);
    sheet.pass(1);
    expect(sheet.held()).toBe(false);
  });

  it('holds nothing else', () => {
    const holds = (pathname: string, setup: Partial<RevealSetup>, withTransition = true) => {
      const page = reveal(pathname, setup);
      page.fire(withTransition);
      return page.held();
    };
    expect(holds('/fantasy', { ...fresh, ...from('/') }), 'the arrival that is held').toBe(true);

    expect(holds('/fantasy', { navigationType: 'back_forward', ...from('/') }), 'Back or Forward').toBe(false);
    expect(holds('/fantasy', { navigationType: 'reload', ...from('/') }), 'a reload').toBe(false);
    expect(holds('/fantasy/raids', { ...fresh, ...from('/fantasy') }), 'tab to tab').toBe(false);
    expect(holds('/fantasy', { ...fresh }), 'a direct visit').toBe(false);
    expect(holds('/fantasy', { ...fresh, ...from('/') }, false), 'no view transition').toBe(false);
    expect(holds('/fantasy', { ...fresh, ...from('/'), reportsPaints: false }), 'no paint entries').toBe(false);
    expect(holds('/', { ...fresh, ...from('/fantasy') }), 'into formal').toBe(false);

    // Restored from the back-forward cache, the document is revealed again, and its navigation is still the first one.
    const sheet = reveal('/fantasy', { ...fresh, ...from('/') });
    sheet.fire(true);
    sheet.paint();
    expect(sheet.fire(true).arrival).toBe('into-fantasy');
    expect(sheet.held(), 'the same document revealed again').toBe(false);

    // A home page's own copy, on the arrival it plays.
    const formal = revealOf(HOME)('/', { ...fresh, ...from('/fantasy') });
    expect(formal.fire(true).arrival).toBe('into-formal');
    expect(formal.held(), "into formal, by a home page's copy").toBe(false);
  });

  it('ships a script that can sit inline', () => {
    for (const source of [HOME, FANTASY]) {
      expect(source).not.toMatch(/import|export|<\/script/i);
      expect(source).toContain('typeof navigation');
    }
    // Caps of this project's own, not the spec's budgets (§10), so that neither copy grows unnoticed. They differ because
    // only a fantasy page holds the haze. A home page never does, and its HTML has to fit a first response (ADR 3), so its
    // copy ships without that code.
    expect(Buffer.byteLength(HOME)).toBeLessThan(2000);
    expect(HOME).not.toContain('PerformanceObserver');
    expect(Buffer.byteLength(FANTASY)).toBeLessThan(2500);
  });
});

// The switch may not move when the mode changes. So its place, its size and the measures of the frame around it are in
// one stylesheet, bar.css, which both themes' stylesheets import (site spec §14).
describe("the switch's place", () => {
  /** A stylesheet without its comments, and its rules: those inside a media query too, by their own selectors. */
  function sheet(name: string) {
    const css = readFileSync(new URL(`../../src/styles/${name}.css`, import.meta.url), 'utf8').replace(
      /\/\*[\s\S]*?\*\//g,
      '',
    );
    const rules = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(([, selectors, body]) => ({
      selectors: selectors!.split(',').map((selector) => selector.trim()),
      declared: new Map(
        body!
          .split(';')
          .map((line) => line.split(/:([\s\S]*)/).map((part) => part.trim()))
          .filter(([property]) => property)
          .map(([property, value]) => [property!, value!]),
      ),
    }));
    return { name, css, rules };
  }

  const bar = sheet('bar');
  const themes = [sheet('fantasy'), sheet('site-switch')];

  /** What `rules` declare of the properties `matching`, each as "selector: property". */
  const declaring = (rules: typeof bar.rules, matching: RegExp) =>
    rules.flatMap(({ selectors, declared }) =>
      [...declared.keys()].filter((name) => matching.test(name)).map((name) => `${selectors.join(', ')}: ${name}`),
    );

  it('comes from one file', () => {
    for (const { name, css } of themes) expect(css, `${name}.css`).toMatch(/@import '\.\/bar\.css';/);
    for (const property of ['--bar-edge', '--bar-top', '--bar-pad', '--bar-switch']) {
      expect(declaring(bar.rules, new RegExp(`^${property}$`)), property).toContain(`body: ${property}`);
    }
    // The two themes' own measures differ.
    expect(bar.css).not.toMatch(/--gutter|--page-width/);
    const place = bar.rules.find(({ selectors }) => selectors.join() === '.mode-switch')!.declared;
    expect(place.get('position')).toBe('absolute');
    // The inset inside the frame, and the frame's border.
    for (const side of ['top', 'right']) expect(place.get(side), side).toMatch(/var\(--bar-pad\) \+ 1px/);
  });

  it('is never moved by a theme', () => {
    const PLACE = new RegExp(
      '^(position|top|right|bottom|left|inset.*|display|flex.*|(row-|column-)?gap|margin.*|padding.*|font.*|' +
        'line-height|letter-spacing|(min-|max-)?(width|height|inline-size|block-size)|border|border-width|' +
        'border-(top|right|bottom|left|inline|block).*|transform|translate|scale|rotate|zoom)$',
    );
    for (const { name, rules } of themes) {
      const styling = rules.filter(({ selectors }) => selectors.some((selector) => selector.includes('.mode-switch')));
      expect(styling.length, `${name}.css gives the switch its colors`).toBeGreaterThan(0);
      expect(declaring(styling, PLACE), `${name}.css`).toEqual([]);
      expect(declaring(rules, /^--bar-/), `${name}.css`).toEqual([]);
    }
  });

  it('has no positioned ancestor', () => {
    // Any of these would make the bar or the body what the switch is placed against, on one page only.
    const HOLDS =
      /^(position|transform|translate|scale|rotate|perspective|(backdrop-)?filter|contain|container.*|will-change)$/;
    // The elements themselves: a pseudo-element of theirs, such as the bar's diamond, holds nothing.
    const ancestor = /^(html|body|\.fantasy-bar|\.site-header(\.has-switch)?)$/;
    for (const { name, rules } of [bar, ...themes, sheet('base'), sheet('site')]) {
      const around = rules.filter(({ selectors }) => selectors.some((selector) => ancestor.test(selector)));
      expect(declaring(around, HOLDS), `${name}.css`).toEqual([]);
    }
  });
});

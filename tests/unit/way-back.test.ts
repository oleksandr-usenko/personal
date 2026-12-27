import { describe, expect, it } from 'vitest';
import { runInTab, type Tab } from '../../scripts/way-back-harness';
import {
  borrowedCvHomes,
  cvBackScript,
  noteAgainScript,
  noteHomeScript,
  wayBack,
  wayBackRoutes,
  wayBackScript,
} from '../../src/lib/way-back';

// The way back from the character sheet, and from the English CV, to the home page a visitor came from (translations
// spec §4). A home page notes its address in the tab's storage. Any script or extension can write there too, so only an
// address on the fixed list ever becomes a link.
const ROUTES = { '/es': '/es/cv', '/uk': '/cv' };
/** What the storage may hold that is no home page of another language. */
const NO_WAY = [
  ...[null, '', '/', '/es/', '/ES', ' /es', '/es/cv', '/uk/', '/uk#contact', '/de', '//example.com', 'https://example.com/es'],
  ...['javascript:alert(1)', 'toString', 'constructor', '__proto__'],
];

describe('wayBack', () => {
  it("knows every other language's home page, and the CV its readers get", () => {
    expect(wayBackRoutes()).toEqual(ROUTES);
    expect(wayBack('/es', ROUTES)).toEqual({ home: '/es', cv: '/es/cv' });
    expect(wayBack('/uk', ROUTES)).toEqual({ home: '/uk', cv: '/cv' });
  });

  it.each(NO_WAY)('leads nowhere for %j', (stored) => {
    expect(wayBack(stored, ROUTES)).toBeNull();
  });
});

describe('noteHomeScript', () => {
  it("notes the home page's address, and nothing where the storage is blocked", () => {
    expect(noteHomeScript('/es')).toBe('try{sessionStorage.setItem("home","/es")}catch{}');
    expect(runInTab(noteHomeScript('/es'), {}).ran).toBe('/es');
    // The last home page counts.
    expect(runInTab(noteHomeScript('/'), { noted: '/es' }).ran).toBe('/');
    for (const throws of ['storage', 'item'] as const) expect(runInTab(noteHomeScript('/es'), { throws }).ran).toBeNull();
  });
});

describe('noteAgainScript', () => {
  it('notes the address whenever the page is shown, and not before', () => {
    expect(runInTab(noteAgainScript('/es'), { noted: '/' })).toEqual({ ran: '/', shown: '/es' });
    for (const throws of ['storage', 'item'] as const) expect(runInTab(noteAgainScript('/es'), { throws }).shown).toBeNull();
  });
});

describe("the sheet's script", () => {
  /** Where the sheet's links lead once its script has run. The last one isn't the switch's, so it never changes. */
  function sheetLinks(tab: Tab): string[] {
    const links = [
      { href: '/', within: '.mode-switch' },
      { href: '/fantasy', within: '.mode-switch' },
      { href: '/cv', within: '.fantasy-footer' },
      { href: '/cv', within: 'main' },
      { href: '/', within: 'main' },
    ];
    runInTab(wayBackScript(wayBackRoutes()), tab, links);
    return links.map(({ href }) => href);
  }
  const ENGLISH = ['/', '/fantasy', '/cv', '/cv', '/'];

  it('leads back to the home page noted, and to the CV of its language', () => {
    expect(sheetLinks({ noted: '/es' })).toEqual(['/es', '/fantasy', '/es/cv', '/es/cv', '/']);
    expect(sheetLinks({ noted: '/uk' })).toEqual(['/uk', '/fantasy', '/cv', '/cv', '/']);
  });

  it.each(NO_WAY)('leaves the English links when the tab holds %j', (noted) => {
    expect(sheetLinks({ noted })).toEqual(ENGLISH);
  });

  it.each(['storage', 'item'] as const)('leaves them when the %s throws', (throws) => {
    expect(sheetLinks({ noted: '/es', throws })).toEqual(ENGLISH);
  });
});

describe("the English CV's script", () => {
  it('is for the languages without a CV of their own', () => {
    expect(borrowedCvHomes()).toEqual(['/uk']);
    expect(
      borrowedCvHomes({
        en: { home: '/', ownCv: true },
        es: { home: '/es', ownCv: true },
        xx: { home: '/xx', ownCv: false },
      }),
    ).toEqual(['/xx']);
  });

  const BACK = { href: '/', within: '.cv-back' };
  const WRITE = { href: '/#contact', within: '.cv-button' };
  const DOWNLOAD = { href: '/oleksandr-usenko-cv.pdf', within: '.cv-download' };

  /** Where the links of a CV's bar lead once the script has run, in a tab like this one. */
  function barLinks(tab: Tab, bar = [BACK, DOWNLOAD, WRITE]): string[] {
    const links = structuredClone(bar);
    runInTab(cvBackScript(borrowedCvHomes()), tab, links);
    return links.map(({ href }) => href);
  }
  const ENGLISH = [BACK.href, DOWNLOAD.href, WRITE.href];

  it('leads back to the home page of such a language, and to its contact form', () => {
    expect(barLinks({ noted: '/uk' })).toEqual(['/uk', DOWNLOAD.href, '/uk#contact']);
  });

  it.each(['/es', ...NO_WAY])('leaves the English links when the tab holds %j', (noted) => {
    expect(barLinks({ noted })).toEqual(ENGLISH);
  });

  it.each(['storage', 'item'] as const)('leaves them when the %s throws', (throws) => {
    expect(barLinks({ noted: '/uk', throws })).toEqual(ENGLISH);
  });

  it('does without a link that the page lacks', () => {
    expect(barLinks({ noted: '/uk' }, [WRITE])).toEqual(['/uk#contact']);
    expect(barLinks({ noted: '/uk' }, [BACK])).toEqual(['/uk']);
    expect(barLinks({ noted: '/uk' }, [])).toEqual([]);
  });
});

it('ships scripts that can sit inline', () => {
  for (const source of [noteHomeScript('/es'), noteAgainScript('/es'), wayBackScript(ROUTES), cvBackScript(['/uk'])]) {
    expect(source).not.toMatch(/import|export|<\/script/i);
  }
});

import { createContext, runInContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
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
const ROUTES = { '/es': '/es/cv' };
/** What the storage may hold that is no home page of another language. */
const NO_WAY = [
  ...[null, '', '/', '/es/', '/ES', ' /es', '/es/cv', '/uk', '//example.com', 'https://example.com/es'],
  ...['javascript:alert(1)', 'toString', 'constructor', '__proto__'],
];

describe('wayBack', () => {
  it("knows every other language's home page, and the CV its readers get", () => {
    expect(wayBackRoutes()).toEqual(ROUTES);
    expect(wayBack('/es', ROUTES)).toEqual({ home: '/es', cv: '/es/cv' });
  });

  it.each(NO_WAY)('leads nowhere for %j', (stored) => {
    expect(wayBack(stored, ROUTES)).toBeNull();
  });
});

/** A tab's storage, as a page's script gets it. */
interface Tab {
  /** What it holds; null for nothing noted yet. */
  noted?: string | null;
  /** How it fails: when the script asks for `sessionStorage` itself, or for what is in it. */
  throws?: 'storage' | 'item';
}

/** A link on the page the script runs on. */
interface Link {
  href: string;
  /** The element around it, or the link's own class, that a selector can ask for. */
  within: string;
}

/**
 * Runs `source` in a fresh context that holds only what the script may use of a browser: the tab's storage, and a
 * document that finds `links` by their address and by what they stand in. Gives what the storage holds afterwards, and
 * once the page has been shown, as after loading or when the browser brings it back from its cache.
 */
function run(source: string, { noted = null, throws }: Tab, links: Link[] = []): { ran: string | null; shown: string | null } {
  const blocked = () => {
    throw new Error('The storage is blocked');
  };
  let stored = noted;
  const storage = {
    getItem: (key: string) => (throws ? blocked() : key === 'home' ? stored : null),
    setItem: (key: string, value: string) => {
      if (throws) blocked();
      if (key === 'home') stored = value;
    },
  };
  const querySelectorAll = (selector: string) => {
    const [, within, href] = /^(\.[\w-]+)?\s?(?:a(?:\[href="([^"]+)"\])?)?$/.exec(selector)!;
    return links.filter((link) => (!within || link.within === within) && (!href || link.href === href));
  };
  const onShow: (() => void)[] = [];
  const context = createContext({
    addEventListener: (type: string, listener: () => void) => {
      if (type === 'pageshow') onShow.push(listener);
    },
    document: { querySelectorAll, querySelector: (selector: string) => querySelectorAll(selector)[0] ?? null },
  });
  Object.defineProperty(context, 'sessionStorage', { get: () => (throws === 'storage' ? blocked() : storage) });
  runInContext(source, context);
  const ran = stored;
  for (const listener of onShow) listener();
  return { ran, shown: stored };
}

describe('noteHomeScript', () => {
  it("notes the home page's address, and nothing where the storage is blocked", () => {
    expect(noteHomeScript('/es')).toBe('try{sessionStorage.setItem("home","/es")}catch{}');
    expect(run(noteHomeScript('/es'), {}).ran).toBe('/es');
    // The last home page counts.
    expect(run(noteHomeScript('/'), { noted: '/es' }).ran).toBe('/');
    for (const throws of ['storage', 'item'] as const) expect(run(noteHomeScript('/es'), { throws }).ran).toBeNull();
  });
});

describe('noteAgainScript', () => {
  it('notes the address whenever the page is shown, and not before', () => {
    expect(run(noteAgainScript('/es'), { noted: '/' })).toEqual({ ran: '/', shown: '/es' });
    for (const throws of ['storage', 'item'] as const) expect(run(noteAgainScript('/es'), { throws }).shown).toBeNull();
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
    run(wayBackScript(wayBackRoutes()), tab, links);
    return links.map(({ href }) => href);
  }
  const ENGLISH = ['/', '/fantasy', '/cv', '/cv', '/'];

  it('leads back to the home page noted, and to the CV of its language', () => {
    expect(sheetLinks({ noted: '/es' })).toEqual(['/es', '/fantasy', '/es/cv', '/es/cv', '/']);
  });

  it.each(NO_WAY)('leaves the English links when the tab holds %j', (noted) => {
    expect(sheetLinks({ noted })).toEqual(ENGLISH);
  });

  it.each(['storage', 'item'] as const)('leaves them when the %s throws', (throws) => {
    expect(sheetLinks({ noted: '/es', throws })).toEqual(ENGLISH);
  });
});

// A made-up language that borrows the English CV: none exists yet.
describe("the English CV's script", () => {
  it('is for the languages without a CV of their own', () => {
    expect(borrowedCvHomes()).toEqual([]);
    expect(
      borrowedCvHomes({
        en: { home: '/', ownCv: true },
        es: { home: '/es', ownCv: true },
        xx: { home: '/xx', ownCv: false },
      }),
    ).toEqual(['/xx']);
  });

  /** Where the CV's back link leads once the script has run, in a tab like this one. */
  function backLink(tab: Tab): string {
    const back = { href: '/', within: '.cv-back' };
    run(cvBackScript(['/xx']), tab, [back]);
    return back.href;
  }

  it('leads back to the home page of such a language, and of no other', () => {
    expect(backLink({ noted: '/xx' })).toBe('/xx');
    for (const noted of ['/es', '/xx/', ...NO_WAY]) expect(backLink({ noted }), String(noted)).toBe('/');
    for (const throws of ['storage', 'item'] as const) expect(backLink({ noted: '/xx', throws }), throws).toBe('/');
  });
});

it('ships scripts that can sit inline', () => {
  for (const source of [noteHomeScript('/es'), noteAgainScript('/es'), wayBackScript(ROUTES), cvBackScript(['/xx'])]) {
    expect(source).not.toMatch(/import|export|<\/script/i);
  }
});

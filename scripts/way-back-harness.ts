/**
 * Runs the inline scripts of the way back (`way-back.ts`) outside a browser, for their unit test and for
 * `check-build.ts`, which runs the copy the character sheet ships.
 */
import { createContext, runInContext } from 'node:vm';

/** A tab's storage, as a page's script gets it. */
export interface Tab {
  /** What it holds; null for nothing noted yet. */
  noted?: string | null;
  /** How it fails: when the script asks for `sessionStorage` itself, or for what is in it. */
  throws?: 'storage' | 'item';
}

/** A link on the page the script runs on. */
export interface TabLink {
  href: string;
  /** The element around it, or the link's own class, that a selector can ask for. */
  within: string;
}

/**
 * Runs `source` in a fresh context that holds only what the script may use of a browser: the tab's storage, and a
 * document that finds `links` by their address and by what they stand in. Gives what the storage holds afterwards, and
 * once the page has been shown, as after loading or when the browser brings it back from its cache.
 */
export function runInTab(
  source: string,
  { noted = null, throws }: Tab,
  links: TabLink[] = [],
): { ran: string | null; shown: string | null } {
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

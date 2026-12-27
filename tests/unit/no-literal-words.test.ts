import { readdirSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every language's pages render the same components, so a word written into one of them would be English on a Spanish
// page. Their words live in src/data/words.<lang>.ts (translations spec §5); this test reads the components' source.

const ROOT = new URL('../../', import.meta.url);
const COMPONENTS = 'src/components/';
const SITE = `${COMPONENTS}site/`;
/** The folders whose words stay in English (spec §1): the fantasy pages' parts and the drawings of the covers. */
const IN_ENGLISH = [`${COMPONENTS}fantasy/`, `${SITE}covers/`];

const TRANSLATED = [
  'src/layouts/BaseLayout.astro',
  `${SITE}HomePage.astro`,
  `${COMPONENTS}cv/CvPage.astro`,
  `${SITE}ContactSentPage.astro`,
  `${SITE}ContactErrorPage.astro`,
  `${SITE}OgHomeCard.astro`,
  `${SITE}SiteHeader.astro`,
  `${SITE}SiteFooter.astro`,
  `${SITE}Hero.astro`,
  `${SITE}Portrait.astro`,
  `${SITE}SkillTags.astro`,
  `${SITE}PortfolioSection.astro`,
  `${SITE}ExperienceSection.astro`,
  `${SITE}SkillsSection.astro`,
  `${SITE}ContactSection.astro`,
  `${COMPONENTS}ContactFields.astro`,
  `${COMPONENTS}ExternalLink.astro`,
  `${COMPONENTS}LanguageSwitch.astro`,
  `${COMPONENTS}ObfuscatedEmail.astro`,
];

/** The shared parts that aren't on that list, and why. */
const EXCEPTIONS: Record<string, string> = {
  [`${COMPONENTS}ContactScript.astro`]: 'loads the form script and renders nothing',
  [`${COMPONENTS}CvWayBack.astro`]: 'is a script at the end of the page and renders nothing',
  [`${COMPONENTS}HazeWarmUp.astro`]: 'draws shapes without a word, hidden from a screen reader',
  [`${COMPONENTS}LateScripts.astro`]: 'holds scripts until the first paint and renders nothing',
  [`${COMPONENTS}ModeReveal.astro`]: 'is a script in the head and renders nothing',
  [`${COMPONENTS}ModeSwitch.astro`]: 'says "Formal" and "Fantasy" in every language (spec §4); its name is a prop',
  [`${COMPONENTS}NoteHome.astro`]: 'is a script in the head and renders nothing',
  [`${COMPONENTS}WayBack.astro`]: 'is a script at the end of the page and renders nothing',
  [`${SITE}HomeScripts.astro`]: 'loads two scripts and renders nothing',
};

/** The one value that goes in as markup: the JSON-LD of BaseLayout.astro, which is data in a script and not a word. */
const SET_HTML: Record<string, string[]> = { 'src/layouts/BaseLayout.astro': ['{jsonLdText}'] };

/** Names that are the same in every language, and what the social image's page is called: it is no page for people. */
const ALLOWED = [
  'LinkedIn',
  'GitHub',
  'Oleksandr Usenko, social image',
  'The picture shown when a link to the site is shared.',
];

/** A value in braces, with one more pair inside it: a template literal's `${…}`, or an object. */
const BRACES = String.raw`\{(?:[^{}]|\{[^{}]*\})*\}`;
/** A tag from its "<" to its own ">", past any ">" inside a value. */
const TAG = new RegExp(String.raw`</?[a-z!](?:[^>{}"']|"[^"]*"|'[^']*'|${BRACES})*>`, 'gi');
/** The attributes and props whose value a visitor reads or hears; a component's own end in "label" (`submitLabel`). */
const SPOKEN = new RegExp(
  String.raw`(?<![\w-])(?:aria-label|alt|title|placeholder|description|\w*label)=("[^"]*"|'[^']*'|${BRACES})`,
  'gi',
);

/** A string an expression between the tags shows: alone, as a ternary's branch, or after `&&`, `||` or `??`. */
const SHOWN = /(?:[{?:]|&&|\|\|)[\s(]*("[^"]*"|'[^']*'|`[^`]*`)/g;
/** `set:html`, with its value where it has one. */
const HTML = new RegExp(String.raw`(?<![\w-])set:html(?:=("[^"]*"|'[^']*'|${BRACES}))?`, 'g');

const hasLetter = (text: string) => /\p{L}/u.test(text);

/**
 * The words a component's markup holds itself: as text between its tags and expressions or in one of those expressions,
 * and in its attributes. And every value it sets as markup, which a page's words never are.
 */
function wordsIn(source: string): { text: string[]; attributes: string[]; html: string[] } {
  const template = source
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/<!--[\s\S]*?-->|\{\/\*[\s\S]*?\*\/\}/g, '');
  const html = [...template.matchAll(HTML)].map((match) => match[1] ?? '');
  const markup = template.replace(/<(style|script)\b(?:[^>]*[^>/])?>[\s\S]*?<\/\1>/g, '');
  // An arrow's ">" ends no tag: what follows it is code.
  const withoutTags = markup.replace(TAG, '<>').replaceAll('=>', '');
  const text = [...withoutTags.matchAll(/[>}]([^<>{}]*)(?=[<{])/g)].map((match) => match[1]!.trim());
  const shown = [...withoutTags.matchAll(SHOWN)].map((match) =>
    match[1]!.slice(1, -1).replace(/\$\{[^{}]*\}/g, '').trim(),
  );
  const attributes = [...markup.matchAll(TAG)].flatMap(([tag]) =>
    [...tag.matchAll(SPOKEN)].flatMap((match) => {
      // A quoted value is one string; one in braces may hold several, and a template literal's own expressions aren't words.
      const strings = match[1]!.replace(/\$\{[^{}]*\}/g, '').match(/"[^"]*"|'[^']*'|`[^`]*`/g) ?? [];
      return strings.map((string) => string.slice(1, -1).trim());
    }),
  );
  const own = (words: string[]) => words.filter((word) => hasLetter(word) && !ALLOWED.includes(word));
  return { text: own([...text, ...shown]), attributes: own(attributes), html };
}

describe('the translated components hold no words of their own', () => {
  it.each(TRANSLATED)('%s', (path) => {
    expect(wordsIn(readFileSync(new URL(path, ROOT), 'utf8'))).toEqual({
      text: [],
      attributes: [],
      html: SET_HTML[path] ?? [],
    });
  });

  it('are every component, but the fantasy ones, the covers and the exceptions', () => {
    const files = readdirSync(new URL(COMPONENTS, ROOT), { recursive: true, encoding: 'utf8' })
      .map((file) => COMPONENTS + file.split(sep).join('/'))
      .filter((file) => file.endsWith('.astro') && !IN_ENGLISH.some((folder) => file.startsWith(folder)));
    expect(files.filter((file) => !TRANSLATED.includes(file)).sort()).toEqual(Object.keys(EXCEPTIONS).sort());
  });
});

describe('the reading of a component', () => {
  it('finds each word a visitor would read, and nothing else', () => {
    const source = `---
const title = 'Frontmatter';
---
<!-- A comment -->
<nav aria-label="Main" class={open ? 'bar' : 'line'} data-user={user}>
  {/* Another */}
  {items.map((item) => (
    <a href="/#one" title={item.title}>{item.name} opens</a>
  ))}
  {count}, <b>{'>'}</b> © {year} GitHub
  <img alt={\`Portrait of \${name}\`} sizes="170px" width={170} />
  <Fields submitLabel="Send" aria-labelledby="heading" label={words.label} />
  <p set:html={words.intro} />Last one<br />
  {down ? 'Down' : 'Still up'} {note || "No note"} {name ?? ('Nobody')} {late && \`Late by \${days} days\`} {'Alone'}
  {kind === 'plain' ? <i class={wide ? 'wide' : ''} /> : words[kind]}
</nav>
<script type="application/json" set:html={data}></script>
<script>const inScript = '<p>Script</p>';</script>
<style>
  .a > .b { color: red; }
</style>
`;
    expect(wordsIn(source)).toEqual({
      text: ['opens', 'Last one', 'Down', 'Still up', 'No note', 'Nobody', 'Late by  days', 'Alone'],
      attributes: ['Main', 'Portrait of', 'Send'],
      html: ['{words.intro}', '{data}'],
    });
  });
});

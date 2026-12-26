import { readdirSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every language's pages render the same components, so a word written into one of them would be English on a Spanish
// page. Their words live in src/data/words.<lang>.ts (translations spec §5); this test reads the components' source.

const ROOT = new URL('../../', import.meta.url);
const SITE = 'src/components/site/';

const TRANSLATED = [
  'src/layouts/BaseLayout.astro',
  `${SITE}HomePage.astro`,
  'src/components/cv/CvPage.astro',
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
  'src/components/ContactFields.astro',
  'src/components/ExternalLink.astro',
  'src/components/ObfuscatedEmail.astro',
];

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
  String.raw`(?<![\w-])(?:aria-label|alt|title|placeholder|description|set:html|\w*label)=("[^"]*"|'[^']*'|${BRACES})`,
  'gi',
);

const hasLetter = (text: string) => /\p{L}/u.test(text);

/** The words a component's markup holds itself: as text between its tags and expressions, and in its attributes. */
function wordsIn(source: string): { text: string[]; attributes: string[] } {
  const markup = source
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/<!--[\s\S]*?-->|\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/<(style|script)\b(?:[^>]*[^>/])?>[\s\S]*?<\/\1>/g, '');
  // An arrow's ">" ends no tag: what follows it is code.
  const withoutTags = markup.replace(TAG, '<>').replaceAll('=>', '');
  const text = [...withoutTags.matchAll(/[>}]([^<>{}]*)(?=[<{])/g)].map((match) => match[1]!.trim());
  const attributes = [...markup.matchAll(TAG)].flatMap(([tag]) =>
    [...tag.matchAll(SPOKEN)].flatMap((match) => {
      // A quoted value is one string; one in braces may hold several, and a template literal's own expressions aren't words.
      const strings = match[1]!.replace(/\$\{[^{}]*\}/g, '').match(/"[^"]*"|'[^']*'|`[^`]*`/g) ?? [];
      return strings.map((string) => string.slice(1, -1).trim());
    }),
  );
  const own = (words: string[]) => words.filter((word) => hasLetter(word) && !ALLOWED.includes(word));
  return { text: own(text), attributes: own(attributes) };
}

describe('the translated components hold no words of their own', () => {
  it.each(TRANSLATED)('%s', (path) => {
    expect(wordsIn(readFileSync(new URL(path, ROOT), 'utf8'))).toEqual({ text: [], attributes: [] });
  });

  it('are every component of the main site, but the covers', () => {
    const files = readdirSync(new URL(SITE, ROOT), { recursive: true, encoding: 'utf8' })
      .map((file) => file.split(sep).join('/'))
      .filter((file) => file.endsWith('.astro') && !file.startsWith('covers/'))
      .map((file) => SITE + file);
    expect(files.filter((file) => !TRANSLATED.includes(file))).toEqual([]);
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
</nav>
<script>const inScript = '<p>Script</p>';</script>
<style>
  .a > .b { color: red; }
</style>
`;
    expect(wordsIn(source)).toEqual({ text: ['opens', 'Last one'], attributes: ['Main', 'Portrait of', 'Send'] });
  });
});

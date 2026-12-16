import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// The project's instructions for Claude Code: the root CLAUDE.md, read in every session, and the files in .claude/rules/,
// each read only when a file its `paths` match is read or edited. Nothing tells a session that a rule didn't load, so a
// glob that matches nothing, or a file a rule names that its globs miss, leaves the rule unread exactly where it applies.
// Ported from Lessonberg's packages/core/test/project-rules.test.ts.

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const RULES = '.claude/rules';
const SPECS = 'docs/superpowers/specs';
const ROOT_LIMIT = 12_000;
const RULE_LIMIT = 10_000;

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
const ruleFiles = readdirSync(join(ROOT, RULES)).filter((name) => name.endsWith('.md')).sort();

/** A glob's alternatives: each {a,b} gives one per comma. Braces don't nest. */
function expand(glob: string): string[] {
  const open = glob.indexOf('{');
  if (open < 0) {
    if (glob.includes('}')) throw new Error(`"${glob}": a } without its {`);
    return [glob];
  }
  const close = glob.indexOf('}', open);
  const inside = glob.slice(open + 1, close);
  if (close < 0 || inside.includes('{')) throw new Error(`"${glob}": braces must close, and can't nest`);
  return inside.split(',').flatMap((choice) => expand(glob.slice(0, open) + choice + glob.slice(close + 1)));
}

/** Whether a path matches a glob without braces: `*` stays within a folder, `**` crosses any number of them. */
function matchesOne(glob: string, path: string): boolean {
  let source = '';
  for (let at = 0; at < glob.length; at++) {
    const char = glob[at]!;
    if (char === '*' && glob[at + 1] === '*') {
      // "**/" may be no folder at all, as in "src/**/*.astro" matching src/Page.astro.
      if (glob[at + 2] === '/') {
        source += '(?:[^/]+/)*';
        at += 2;
      } else {
        source += '.*';
        at += 1;
      }
    } else if (char === '*') source += '[^/]*';
    else source += char.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${source}$`).test(path);
}

const matches = (glob: string, path: string) => expand(glob).some((choice) => matchesOne(choice, path));

type Frontmatter = { paths: string[] } | { error: string };

/**
 * A rule file's `paths`, read strictly: "---", "paths:", a `  - "glob"` line per glob, "---". Claude Code reads YAML, but
 * anything past this one shape is a chance for the list to mean something other than it looks.
 */
function frontmatter(text: string): Frontmatter {
  const lines = text.split('\n');
  if (lines[0] !== '---' || lines[1] !== 'paths:') return { error: 'doesn\'t open with "---" and "paths:"' };
  const paths: string[] = [];
  for (let at = 2; at < lines.length; at++) {
    const line = lines[at]!;
    if (line === '---') return paths.length > 0 ? { paths } : { error: 'has an empty paths list' };
    const glob = /^ {2}- "([^"]+)"$/.exec(line)?.[1];
    if (glob === undefined) return { error: `has a line in its frontmatter that isn't '  - "glob"': ${JSON.stringify(line)}` };
    paths.push(glob);
  }
  return { error: 'has no closing "---"' };
}

/** A rule file's text after its frontmatter. */
const body = (text: string) => text.slice(text.indexOf('\n---\n') + 5);

const rules = ruleFiles.map((name) => {
  const text = read(`${RULES}/${name}`);
  return { name, text, frontmatter: frontmatter(text) };
});
const parsed = rules.flatMap((rule) => ('paths' in rule.frontmatter ? [{ ...rule, paths: rule.frontmatter.paths }] : []));

/**
 * The tracked files a backticked name in a rule's text stands for: the file itself, or one it ends ("contact/handler.ts",
 * "site.css"); for a name with a "/", the files in that folder ("src/lib/contact/") or, with a "*", that glob's. A route
 * ("/api/contact"), a module specifier ("astro:env/server", "@axe-core/playwright") and anything with a space isn't a file.
 */
function named(name: string): string[] {
  if (/\s/.test(name) || name.startsWith('/') || name.startsWith('@') || name.includes(':')) return [];
  if (name.includes('*')) return name.includes('/') ? tracked.filter((path) => matches(name, path)) : [];
  const folder = name.replace(/\/$/, '');
  return tracked.filter(
    (path) =>
      path === name ||
      path.endsWith(`/${name}`) ||
      (name.includes('/') && (path.startsWith(`${folder}/`) || path.includes(`/${folder}/`))),
  );
}

/** A file a rule names that its `paths` leave out on purpose, and why. `name` is as the rule writes it, between backticks. */
type Exception = { rule: string; name: string; why: string };
const EXCEPTIONS: Exception[] = [];

/** Every name in a rule's text that stands for tracked files none of which its `paths` match. */
const unmatched = parsed.flatMap((rule) => {
  const names = new Set([...body(rule.text).matchAll(/`([^`]+)`/g)].map((match) => match[1]!));
  return [...names].flatMap((name) => {
    const files = named(name);
    if (files.length === 0 || files.some((path) => rule.paths.some((glob) => matches(glob, path)))) return [];
    return [{ rule: rule.name, name, files }];
  });
});
const excepted = (entry: { rule: string; name: string }) =>
  EXCEPTIONS.some((exception) => exception.rule === entry.rule && exception.name === entry.name);

/** A file's top-level bullets, each whole. */
const bullets = (text: string) => text.split('\n').filter((line) => line.startsWith('- '));

describe('the glob matcher', () => {
  it('expands braces, one level, more than one group', () => {
    expect(expand('src/lib/{site,format}.ts')).toEqual(['src/lib/site.ts', 'src/lib/format.ts']);
    expect(expand('a/{b,c}/{d,e}.ts')).toEqual(['a/b/d.ts', 'a/b/e.ts', 'a/c/d.ts', 'a/c/e.ts']);
    expect(expand('a/b.ts')).toEqual(['a/b.ts']);
    expect(() => expand('a/{b,{c,d}}.ts')).toThrow(/nest/);
    expect(() => expand('a/{b,c.ts')).toThrow(/close/);
  });

  it('keeps * within a folder', () => {
    expect(matches('src/lib/*.ts', 'src/lib/site.ts')).toBe(true);
    expect(matches('src/lib/*.ts', 'src/lib/contact/handler.ts')).toBe(false);
    expect(matches('tests/unit/contact-*.test.ts', 'tests/unit/contact-handler.test.ts')).toBe(true);
  });

  it('lets ** cross any number of folders, none included', () => {
    expect(matches('src/**/*.astro', 'src/Page.astro')).toBe(true);
    expect(matches('src/**/*.astro', 'src/components/site/Hero.astro')).toBe(true);
    expect(matches('src/**/*.astro', 'src/lib/site.ts')).toBe(false);
    expect(matches('src/lib/contact/**', 'src/lib/contact/handler.ts')).toBe(true);
    expect(matches('src/lib/contact/**', 'src/lib/contacts/x.ts')).toBe(false);
  });

  it('reads everything else as itself', () => {
    expect(matches('src/lib/site.ts', 'src/lib/site.ts')).toBe(true);
    expect(matches('src/lib/site.ts', 'src/lib/sitexts')).toBe(false);
    expect(matches('src/lib/{site,format}.ts', 'src/lib/format.ts')).toBe(true);
    expect(matches('src/lib/{site,format}.ts', 'src/lib/site.tsx')).toBe(false);
  });
});

describe("the rule files' paths", () => {
  // Without `paths`, Claude Code loads a rule file in every session, which is what the root CLAUDE.md is for.
  it('are in every rule file, in the one shape', () => {
    const wrong = rules.flatMap((rule) =>
      'error' in rule.frontmatter ? [`${RULES}/${rule.name} ${rule.frontmatter.error}`] : [],
    );
    expect(wrong, 'A rule file opens with "---", "paths:", a \'  - "glob"\' line per glob and "---"').toEqual([]);
  });

  // A glob that matches nothing is a typo or a file since moved: the rule no longer loads where it was meant to.
  it('each match a tracked file', () => {
    const empty = parsed.flatMap((rule) =>
      rule.paths.flatMap((glob) =>
        expand(glob)
          .filter((choice) => !tracked.some((path) => matchesOne(choice, path)))
          .map((choice) => `${RULES}/${rule.name}: "${glob}"${choice === glob ? '' : ` (its "${choice}")`}`),
      ),
    );
    expect(
      empty,
      "A glob matches no tracked file (git ls-files; a new file counts once it's added): fix the glob, or drop it",
    ).toEqual([]);
  });

  // A rule names the files it governs, so a session that opens one of them should have read it.
  it('cover the files their rules name', () => {
    const left = unmatched
      .filter((entry) => !excepted(entry))
      .map(
        ({ rule, name, files }) =>
          `${RULES}/${rule}: \`${name}\` (${files.slice(0, 3).join(', ')}${files.length > 3 ? ', …' : ''})`,
      );
    expect(
      left,
      "A rule names a file its paths don't match, so it doesn't load there: add a glob that matches it, or, when another rule file covers it, an exception with its reason",
    ).toEqual([]);
  });

  it('have no exception that no longer applies', () => {
    const stale = EXCEPTIONS.filter(
      (exception) => !unmatched.some((entry) => entry.rule === exception.rule && entry.name === exception.name),
    );
    expect(
      stale.map(({ rule, name }) => `${rule}: \`${name}\``),
      'An exception no longer matches a name its paths miss: remove it',
    ).toEqual([]);
  });
});

describe('the lists', () => {
  // The root's list is how a session planning across areas finds a file that hasn't loaded.
  it('in the root CLAUDE.md name every rule file, and only those', () => {
    const listed = [...read('CLAUDE.md').matchAll(/^- `\.claude\/rules\/([^`]+)`: /gm)].map((match) => match[1]!);
    expect(
      ruleFiles.filter((name) => !listed.includes(name)),
      'A rule file the root CLAUDE.md\'s "Rules for one area" doesn\'t list: add its line',
    ).toEqual([]);
    expect(
      listed.filter((name) => !ruleFiles.includes(name)),
      `CLAUDE.md lists a rule file that isn't in ${RULES}: fix or remove its line`,
    ).toEqual([]);
  });

  // Code comments and rules cite a spec by the name in the index, so a spec missing from it can't be found by that name.
  it("in the specs' index name every spec, and only those", () => {
    const listed = [...read(`${SPECS}/README.md`).matchAll(/^\|[^|]*\| \[[^\]]+\]\(([^)]+)\) \|/gm)].map(
      (match) => match[1]!,
    );
    const specs = readdirSync(join(ROOT, SPECS)).filter((name) => name.endsWith('.md') && name !== 'README.md');
    expect(specs.filter((name) => !listed.includes(name)), `A spec ${SPECS}/README.md doesn't list: add its row`).toEqual([]);
    expect(
      listed.filter((name) => !specs.includes(name)),
      `${SPECS}/README.md lists a spec that isn't there: fix or remove its row`,
    ).toEqual([]);
  });
});

describe("the instructions' size", () => {
  // The root loads in every session and each rule file with its area, so a long one costs every session that reads it.
  it('keeps the root CLAUDE.md within its limit', () => {
    const size = statSync(join(ROOT, 'CLAUDE.md')).size;
    expect(
      size,
      `CLAUDE.md is ${size} bytes, over ${ROOT_LIMIT}: move a rule for one area into its file in ${RULES}`,
    ).toBeLessThanOrEqual(ROOT_LIMIT);
  });

  it('keeps every rule file within its limit', () => {
    const over = ruleFiles.flatMap((name) => {
      const size = statSync(join(ROOT, RULES, name)).size;
      return size > RULE_LIMIT ? [`${RULES}/${name}: ${size} bytes`] : [];
    });
    expect(over, `A rule file is over ${RULE_LIMIT} bytes: split it into two files, each with its own paths`).toEqual([]);
  });
});

describe('the bullets', () => {
  // A rule moved from one file to another and left behind would be read twice, and changed in one place only.
  it('each live in one file', () => {
    const where = new Map<string, string[]>();
    for (const file of ['CLAUDE.md', ...ruleFiles.map((name) => `${RULES}/${name}`)]) {
      for (const bullet of new Set(bullets(read(file)))) where.set(bullet, [...(where.get(bullet) ?? []), file]);
    }
    const twice = [...where]
      .filter(([, files]) => files.length > 1)
      .map(([bullet, files]) => `${files.join(' and ')}: ${bullet.slice(0, 80)}…`);
    expect(twice, 'The same bullet is in two files: keep it in the one whose paths load it where it applies').toEqual([]);
  });
});

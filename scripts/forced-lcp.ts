/**
 * Measures the forced case of ADR 3: the LCP Lighthouse reports when Chrome logs the largest paint a microsecond after
 * the first. It happens at random, so a passing `pnpm lhci` may not have met it; here every sample does.
 * Run after `pnpm build`, with nothing else busy on the machine: `pnpm lcp:forced [--samples <n>] [<page>...]`, five
 * samples of each page `pnpm lhci` covers by default. A page is its path; its first slash may be left out, since Git
 * Bash on Windows rewrites an argument that starts with one. A page Lighthouse asks for with a slash at its end is asked
 * for that way here too (`es` is `/es/`): without it, the server's redirect would be in the figure (ADR 3).
 * Each sample is one Lighthouse run, as LHCI starts it, on a server like LHCI's; then the trace it recorded is changed
 * (`lcp-trace.ts`) and audited again. A tool for people, not a check: it fails only when it can't measure.
 */
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import fantasy from '../lighthouserc.fantasy.json';
import main from '../lighthouserc.json';
import { forceLateLcp } from './lcp-trace';
import { requireBuild, STATIC_DIR, staticFileFor } from './static-files';

type Audits = Record<string, { numericValue: number }>;
type Server = { port: number; listen(): Promise<void>; close(): Promise<void> };

// LHCI's own server and the Lighthouse it brings, so the figures compare with `pnpm lhci`'s.
const load = createRequire(import.meta.url);
const FallbackServer: new (dir: string, isSinglePageApplication: boolean) => Server =
  load('@lhci/cli/src/collect/fallback-server.js');
const LIGHTHOUSE = join(createRequire(load.resolve('@lhci/cli/package.json')).resolve('lighthouse'), '../../cli/index.js');

const BUDGET = (main.ci.assert.assertions['largest-contentful-paint'][1] as { maxNumericValue: number }).maxNumericValue;

/** The pages `pnpm lhci` covers, each with its run's Lighthouse settings. */
const PAGES = new Map<string, object>([
  ...main.ci.collect.url.map((url): [string, object] => [new URL(url).pathname, {}]),
  ...fantasy.ci.collect.url.map((url): [string, object] => [new URL(url).pathname, fantasy.ci.collect.settings]),
]);

/** A page as Lighthouse asks for it, when it is one of its pages. */
function asListed(page: string): string {
  const bare = (path: string) => path.replace(/^\/|\/$/g, '');
  return [...PAGES.keys()].find((listed) => bare(listed) === bare(page)) ?? `/${bare(page)}`;
}

function options(): { samples: number; pages: string[] } {
  const args = process.argv.slice(2);
  const at = args.indexOf('--samples');
  const samples = at < 0 ? 5 : Number(args.splice(at, 2)[1]);
  if (!Number.isInteger(samples) || samples < 1) throw new Error('--samples needs a whole number, 1 or more');
  const pages = args.length > 0 ? args.map(asListed) : [...PAGES.keys()];
  for (const page of pages) if (!staticFileFor(page)) throw new Error(`${page} is not in the build`);
  return { samples, pages };
}

async function lighthouse(args: string[]): Promise<Audits> {
  const run = [LIGHTHOUSE, ...args, '--quiet', '--output', 'json', '--output-path', 'stdout'];
  const { stdout } = await promisify(execFile)(process.execPath, run, { maxBuffer: 64 * 1024 * 1024 });
  return JSON.parse(stdout).audits;
}

/** One sample: a run as recorded, then the same run with its LCP moved. */
async function sample(url: string, settings: object): Promise<{ recorded: Audits; forced: Audits; element: string }> {
  const dir = mkdtempSync(join(tmpdir(), 'forced-lcp-'));
  try {
    const flags = join(dir, 'flags.json');
    writeFileSync(flags, JSON.stringify({ ...settings, chromeFlags: '--headless=new' }));
    const artifacts = join(dir, 'artifacts');
    const recorded = await lighthouse([url, `-GA=${artifacts}`, '--cli-flags-path', flags]);

    const path = join(artifacts, 'trace.json');
    const trace = JSON.parse(readFileSync(path, 'utf8'));
    const { events, element } = forceLateLcp(trace.traceEvents);
    writeFileSync(path, JSON.stringify({ ...trace, traceEvents: events }));
    return { recorded, forced: await lighthouse([url, `-A=${artifacts}`, '--cli-flags-path', flags]), element };
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

async function run(): Promise<void> {
  requireBuild();
  const { samples, pages } = options();
  const ms = (audits: Audits, audit: string) => audits[audit]!.numericValue;
  const server = new FallbackServer(STATIC_DIR, false);
  await server.listen();
  try {
    for (const page of pages) {
      console.log(`${page} (budget ${BUDGET} ms)`);
      const worst = { lcp: 0, cls: 0 };
      for (let n = 1; n <= samples; n++) {
        const { recorded, forced, element } = await sample(`http://localhost:${server.port}${page}`, PAGES.get(page) ?? {});
        const lcp = ms(forced, 'largest-contentful-paint');
        const step = lcp - ms(forced, 'first-contentful-paint');
        const cls = ms(recorded, 'cumulative-layout-shift');
        const before = ms(recorded, 'largest-contentful-paint');
        console.log(
          `  ${n}. forced LCP ${lcp.toFixed(1)} ms (FCP + ${step.toFixed(1)}), as recorded ${before.toFixed(1)}, ` +
            `CLS ${cls.toFixed(3)}, largest: ${element}`,
        );
        if (step === 0) throw new Error('the changed trace gave the same LCP and FCP: it measured the good case');
        worst.lcp = Math.max(worst.lcp, lcp);
        worst.cls = Math.max(worst.cls, cls);
      }
      console.log(`  worst: ${worst.lcp.toFixed(1)} ms, CLS ${worst.cls.toFixed(3)}`);
    }
  } finally {
    await server.close();
  }
}

run().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

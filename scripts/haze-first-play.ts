/**
 * Measures the golden haze's first play (site spec §7.1): whether a visitor whose browser has never drawn the character
 * sheet sees the whole of it. The first time, the browser has to compile the graphics card's programs for the sheet and
 * the haze, and the hold on the arriving page and the warm-up on the home page get that done before the haze moves. When
 * the sheet comes to be drawn with something the warm-up's sample lacks, this shows it.
 * Run after `pnpm build`, on a computer with a graphics card and nothing else busy on it:
 * `pnpm haze:first-play [--samples <n>]`, by default five samples of a click after a 300 ms hover and five of a tap.
 * Each sample is a new browser with an empty profile. It opens `/`, switches to fantasy, and does both once more: that
 * second play is the control. The figures come from Chromium's trace. A tool for people, not a check: it fails only
 * when it can't measure, as when the trace shows no program being compiled at all. It counts the ones Dawn compiles, so
 * that means no graphics card, as in CI, or a Chromium that draws without Dawn on this computer.
 */
import { createRequire } from 'node:module';
import { chromium, type CDPSession, type Page } from '@playwright/test';
import { requireBuild, STATIC_DIR } from './static-files';

type Server = { port: number; listen(): Promise<void>; close(): Promise<void> };
type TraceEvent = { name: string; ts: number };

/** One play, in frames, programs and ms. */
interface Play {
  /** The frames that were shown while the haze ran, of about 57. */
  frames: number;
  /** The longest time between two of them. */
  gap: number;
  /** How long the haze waited at its start: about nothing unless it is held. */
  held: number;
  /** From the click to the haze's end. */
  finished: number;
  /** The programs compiled while the haze ran, and altogether, from before the pointer reached the switch. */
  late: number;
  compiled: number;
}

/** What makes a play whole: this many frames at least, and no longer a gap, in ms, between two of them. */
const WHOLE = { frames: 45, gap: 100 };
/** How long the pointer is on the switch before the click, and how long the button or the finger is down, in ms. */
const HOVER_MS = 300;
const PRESS_MS = 70;
/** How long `/` is left alone before a play: its own animation takes 1.5 s. */
const SETTLE_MS = 2_500;
/** What the trace holds: the page's marks, each frame that was shown, and each program as Dawn compiles it. */
const CATEGORIES = 'blink.user_timing,disabled-by-default-display.framedisplayed,gpu.dawn';
const FRAME = 'Display::FrameDisplayed';
const PROGRAM = 'CreatePipelineAsyncEvent::InitializeImpl';

/** LHCI's server, as in `forced-lcp.ts`. */
const FallbackServer: new (dir: string, isSinglePageApplication: boolean) => Server = createRequire(import.meta.url)(
  '@lhci/cli/src/collect/fallback-server.js',
);

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
/** The middle value, or the mean of the two in the middle. */
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return (sorted[Math.ceil(half) - 1]! + sorted[Math.floor(half)]!) / 2;
};

/**
 * Runs in every page ahead of its own scripts, and only watches: it marks in the trace what happened when. No function
 * in it has a name: tsx would wrap one in a helper that the page doesn't have.
 */
function watch(): void {
  addEventListener('click', () => performance.mark('haze:click'), true);
  addEventListener('pagereveal', (event) => {
    const { viewTransition } = event as Event & { viewTransition: ViewTransition | null };
    viewTransition?.ready.then(
      () => {
        performance.mark('haze:ready');
        const leaving = document
          .getAnimations()
          .find(({ effect }) => (effect as KeyframeEffect).pseudoElement === '::view-transition-old(root)');
        // Held, it stands at 0. Once it has moved it knows when it set off, however late this looks.
        const looking = setInterval(() => {
          if (!(Number(leaving?.currentTime) > 0)) return;
          clearInterval(looking);
          performance.mark('haze:start', { startTime: Number(leaving!.startTime) });
        }, 10);
        void viewTransition.finished.then(() => performance.mark(`haze:end ${document.documentElement.dataset.arrival}`));
      },
      () => {}, // skipped: the haze didn't play, and the trace has no end to find
    );
  });
}

/** Presses the switch's "Fantasy", with a mouse that has been on it for a while or with a finger. */
async function press(page: Page, devtools: CDPSession, tap: boolean): Promise<void> {
  const modes = page.getByRole('navigation', { name: 'Site mode' });
  const box = await modes.getByRole('link', { name: 'Fantasy' }).boundingBox();
  const at = { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 };
  if (tap) {
    await devtools.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    await sleep(PRESS_MS);
    await devtools.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    return;
  }
  await page.mouse.move(at.x - 300, at.y + 200);
  await page.mouse.move(at.x, at.y, { steps: 8 });
  await sleep(HOVER_MS - PRESS_MS);
  await page.mouse.down();
  await sleep(PRESS_MS);
  await page.mouse.up();
}

/** One play, from `/`, with the trace on. */
async function play(page: Page, devtools: CDPSession, url: string, tap: boolean): Promise<Play> {
  await page.goto(url);
  await sleep(SETTLE_MS);

  const events: TraceEvent[] = [];
  const collect = ({ value }: { value: object[] }) => events.push(...(value as TraceEvent[]));
  devtools.on('Tracing.dataCollected', collect);
  await devtools.send('Tracing.start', { categories: CATEGORIES, transferMode: 'ReportEvents' });
  await press(page, devtools, tap);
  await page.waitForURL(/\/fantasy\/?$/);
  await sleep(SETTLE_MS);
  const complete = new Promise((done) => devtools.once('Tracing.tracingComplete', done));
  await devtools.send('Tracing.end');
  await complete;
  devtools.off('Tracing.dataCollected', collect);
  return measure(events);
}

/** Reads one play off its trace, whose times are in microseconds. */
function measure(events: TraceEvent[]): Play {
  const timesOf = (name: string) => {
    const named = events.filter((event) => event.name === name);
    return named.map((event) => event.ts / 1000).sort((a, b) => a - b);
  };
  const mark = (name: string) => {
    const time = timesOf(`haze:${name}`).at(-1);
    if (time === undefined) throw new Error(`the trace has no "haze:${name}": the haze didn't play`);
    return time;
  };
  const [click, ready, start, end] = [mark('click'), mark('ready'), mark('start'), mark('end into-fantasy')];
  const during = (time: number) => time >= start && time <= end;

  // The trace can name one frame twice, a moment apart.
  const shown = timesOf(FRAME).filter((time, i, all) => i === 0 || time - all[i - 1]! > 4);
  const frames = shown.filter(during);
  // The last gap ends at the first frame without the haze.
  const stops = [start, ...frames, shown.find((time) => time > end) ?? end];
  const programs = timesOf(PROGRAM);
  return {
    frames: frames.length,
    gap: Math.max(...stops.slice(1).map((time, i) => time - stops[i]!)),
    held: Math.max(0, start - ready),
    finished: end - click,
    late: programs.filter(during).length,
    compiled: programs.length,
  };
}

/** The first and the second play of a browser that has never drawn anything. */
async function sample(url: string, tap: boolean): Promise<[first: Play, second: Play]> {
  const context = await chromium.launchPersistentContext('', {
    // The whole browser, headless: Playwright's default, the headless shell, draws without the graphics card.
    channel: 'chromium',
    // Pages are painted and kept as in a visitor's browser: Playwright turns two features for that off. This list of
    // features takes the place of its own.
    ignoreDefaultArgs: ['--disable-back-forward-cache'],
    args: ['--disable-features=MediaRouter,OptimizationHints,NetworkTimeServiceQuerying,AimEnabled,PreconnectToSearch'],
    ...(tap
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 800 } }),
  });
  try {
    const page = context.pages()[0]!;
    await page.addInitScript(watch);
    const devtools = await context.newCDPSession(page);
    return [await play(page, devtools, url, tap), await play(page, devtools, url, tap)];
  } finally {
    await context.close();
  }
}

const isWhole = ({ frames, gap }: Play) => frames >= WHOLE.frames && gap <= WHOLE.gap;
const told = (figure: (name: keyof Play) => number) =>
  `${figure('frames')} frames, longest gap ${figure('gap').toFixed(0)} ms, held ${figure('held').toFixed(0)} ms, ` +
  `programs compiled meanwhile: ${figure('late')}, finished ${figure('finished').toFixed(0)} ms after the click`;

function samplesAsked(): number {
  const [option, value, ...rest] = process.argv.slice(2);
  const samples = option === undefined ? 5 : Number(value);
  if ((option !== undefined && option !== '--samples') || rest.length > 0 || !Number.isInteger(samples) || samples < 1) {
    throw new Error('usage: pnpm haze:first-play [--samples <a whole number, 1 or more>]');
  }
  return samples;
}

async function run(): Promise<void> {
  requireBuild();
  const samples = samplesAsked();
  const server = new FallbackServer(STATIC_DIR, false);
  await server.listen();
  try {
    for (const tap of [false, true]) {
      console.log(tap ? 'A tap, on a phone' : `A click after a ${HOVER_MS} ms hover`);
      const plays = { first: [] as Play[], second: [] as Play[] };
      for (let n = 1; n <= samples; n++) {
        const [first, second] = await sample(`http://localhost:${server.port}/`, tap);
        plays.first.push(first);
        plays.second.push(second);
        for (const [which, one] of Object.entries({ first, second })) {
          console.log(`  ${n}. ${which} play: ${told((name) => one[name])}${isWhole(one) ? '' : ': NOT WHOLE'}`);
        }
      }
      const all = [...plays.first, ...plays.second];
      if (all.every(({ compiled }) => compiled === 0)) {
        throw new Error(
          `the trace has no "${PROGRAM}" (gpu.dawn), so no program was seen being compiled. Likely reasons: the browser ` +
            "drew without a graphics card, or this computer's Chromium doesn't draw through Dawn",
        );
      }
      for (const [which, list] of Object.entries(plays)) {
        const medians = told((name) => median(list.map((one) => one[name])));
        console.log(`  ${which} plays, ${list.filter(isWhole).length} of ${samples} whole, medians: ${medians}`);
      }
    }
  } finally {
    await server.close();
  }
}

run().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

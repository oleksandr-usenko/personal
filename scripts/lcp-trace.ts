/**
 * The change to a recorded trace that puts Lighthouse in the forced case of ADR 3. Chrome logs a page's first
 * contentful paint (FCP) and its largest (LCP) as two events, now and then a microsecond apart though they are the same
 * frame, and Lighthouse then counts every request that finished before the paint toward LCP. `forced-lcp.ts` audits
 * the changed trace.
 */

/** An event of a Chrome trace, as far as this reads it. */
export type TraceEvent = {
  name: string;
  /** Microseconds. */
  ts: number;
  args?: { data?: { navigationId?: string; candidateIndex?: number; nodeName?: string } };
};

const FCP = 'firstContentfulPaint';
const LCP = 'largestContentfulPaint::Candidate';

/**
 * The trace with its LCP one microsecond after its FCP, and the element that painted it. The LCP is the last candidate;
 * one that came later than that already puts Lighthouse in the same case, and stays where it is. Throws when the trace
 * lacks either event, since auditing it unchanged would report the good case as the forced one.
 */
export function forceLateLcp(events: TraceEvent[]): { events: TraceEvent[]; element: string } {
  const paints = events.filter((event) => event.name === FCP);
  const [fcp] = paints;
  if (!fcp || paints.length > 1) throw new Error(`the trace has ${paints.length} ${FCP} events, not 1`);
  const navigation = fcp.args?.data?.navigationId;
  const lcp = events
    .filter((event) => event.name === LCP && event.args?.data?.navigationId === navigation)
    .sort((a, b) => (a.args?.data?.candidateIndex ?? 0) - (b.args?.data?.candidateIndex ?? 0))
    .at(-1);
  if (!lcp) throw new Error(`the trace has no ${LCP} event for the page that painted`);
  const ts = Math.max(lcp.ts, fcp.ts + 1);
  return {
    events: events.map((event) => (event === lcp ? { ...event, ts } : event)),
    element: lcp.args?.data?.nodeName ?? 'unknown',
  };
}

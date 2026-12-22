import { describe, expect, it } from 'vitest';
import { forceLateLcp, type TraceEvent } from '../../scripts/lcp-trace';

const FCP_AT = 5_000;

const paint = (ts = FCP_AT): TraceEvent => ({
  name: 'firstContentfulPaint',
  ts,
  args: { data: { navigationId: 'page' } },
});

const candidate = (ts: number, candidateIndex: number, navigationId = 'page'): TraceEvent => ({
  name: 'largestContentfulPaint::Candidate',
  ts,
  args: { data: { navigationId, candidateIndex, nodeName: `H${candidateIndex}` } },
});

const task: TraceEvent = { name: 'RunTask', ts: 4_000 };

describe('forceLateLcp', () => {
  it('moves the largest paint one microsecond after the first, and nothing else', () => {
    const { events, element } = forceLateLcp([task, paint(), candidate(FCP_AT, 1)]);

    expect(events).toEqual([task, paint(), candidate(FCP_AT + 1, 1)]);
    expect(element).toBe('H1');
  });

  it('moves the last candidate, whichever order the trace has them in', () => {
    const { events, element } = forceLateLcp([candidate(FCP_AT, 2), paint(), candidate(FCP_AT, 1)]);

    expect(events).toEqual([candidate(FCP_AT + 1, 2), paint(), candidate(FCP_AT, 1)]);
    expect(element).toBe('H2');
  });

  it('leaves a largest paint that came later where it is: moving it back would flatter the page', () => {
    const recorded = [paint(), candidate(FCP_AT, 1), candidate(FCP_AT + 40_000, 2)];

    expect(forceLateLcp(recorded).events).toEqual(recorded);
  });

  it('fails when a marker is missing, or more than one page painted', () => {
    expect(() => forceLateLcp([task, candidate(FCP_AT, 1)])).toThrow('0 firstContentfulPaint events, not 1');
    expect(() => forceLateLcp([paint(), paint(9_000), candidate(FCP_AT, 1)])).toThrow('2 firstContentfulPaint events, not 1');
    expect(() => forceLateLcp([task, paint()])).toThrow('no largestContentfulPaint::Candidate event');
    // Another page's candidate, such as an iframe's, is not this page's.
    expect(() => forceLateLcp([paint(), candidate(FCP_AT, 1, 'other')])).toThrow('no largestContentfulPaint::Candidate event');
  });
});

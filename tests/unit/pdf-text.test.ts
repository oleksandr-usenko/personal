import { describe, expect, it } from 'vitest';
import { comparableText } from '../../scripts/pdf-text';

describe('comparableText', () => {
  it('ignores where lines wrapped, which can differ between operating systems', () => {
    // A word broken at its hyphen comes out of the PDF as "on- call" on one machine and "on-call" on another.
    expect(comparableText('the PagerDuty on- call rotation')).toBe(comparableText('the PagerDuty on-call rotation'));
    expect(comparableText('Senior Frontend\nEngineer')).toBe(comparableText('Senior Frontend Engineer'));
  });

  it('still tells different text apart', () => {
    expect(comparableText('Available now')).not.toBe(comparableText('Available soon'));
  });
});

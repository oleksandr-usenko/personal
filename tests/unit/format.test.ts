import { describe, expect, it } from 'vitest';
import { availabilityLine, formatPeriod, tierLabel } from '../../src/lib/format';
import { cv } from '../../src/data/cv';

describe('formatPeriod', () => {
  it('formats a closed period', () => {
    expect(formatPeriod('2025-10', '2026-10')).toBe('Oct 2025 – Oct 2026');
  });
  it('formats an open period', () => {
    expect(formatPeriod('2018-08', 'present')).toBe('Aug 2018 – present');
  });
});

describe('availabilityLine', () => {
  it('says availability, what I am open to and where from', () => {
    expect(availabilityLine(cv)).toBe('Available now for full-time roles and B2B contracts, from Valencia (CET)');
  });
});

describe('tierLabel', () => {
  it('names each tier for assistive tech', () => {
    expect(tierLabel('core')).toBe('core skill');
    expect(tierLabel('strong')).toBe('strong skill');
    expect(tierLabel('working')).toBe('working knowledge');
  });
});

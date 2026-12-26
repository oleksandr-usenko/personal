import { describe, expect, it } from 'vitest';
import {
  availabilityLine,
  availabilityShort,
  formatPeriod,
  openToText,
  statusText,
  tierLabel,
} from '../../src/lib/format';
import { cv } from '../../src/data/cv';

describe('formatPeriod', () => {
  it('formats a closed period', () => {
    expect(formatPeriod('2025-10', '2026-10', 'en')).toBe('Oct 2025 – Oct 2026');
  });
  it('formats an open period', () => {
    expect(formatPeriod('2018-08', 'present', 'en')).toBe('Aug 2018 – present');
  });
});

describe('availabilityLine', () => {
  it('says availability, what I am open to and where from', () => {
    expect(availabilityLine(cv, 'en')).toBe('Available now for full-time roles and B2B contracts, from Valencia (CET)');
  });
});

describe('the availability parts', () => {
  it('names the status alone, for the CV facts column', () => {
    expect(statusText(cv, 'en')).toBe('Available now');
  });
  it('names what I am open to, in sentence case', () => {
    expect(openToText(cv, 'en')).toBe('Full-time roles and B2B contracts');
  });
  it('says availability without the location, for the printed contact line', () => {
    expect(availabilityShort(cv, 'en')).toBe('Available now for full-time roles and B2B contracts');
  });
});

describe('tierLabel', () => {
  it('names each tier for assistive tech', () => {
    expect(tierLabel('core', 'en')).toBe('core skill');
    expect(tierLabel('strong', 'en')).toBe('strong skill');
    expect(tierLabel('working', 'en')).toBe('working knowledge');
  });
});

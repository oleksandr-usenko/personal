import type { Cv, OpenTo, Tier } from '../data/schema';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatYearMonth(value: string): string {
  const [year, month] = value.split('-');
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** "2025-10", "2026-10" → "Oct 2025 – Oct 2026"; an open end reads "present". */
export function formatPeriod(start: string, end: string | 'present'): string {
  return `${formatYearMonth(start)} – ${end === 'present' ? 'present' : formatYearMonth(end)}`;
}

const STATUS_TEXT: Record<Cv['identity']['availability']['status'], string> = {
  'available-now': 'Available now',
  open: 'Open to offers',
  'not-looking': 'Not looking right now',
};

const OPEN_TO_TEXT: Record<OpenTo, string> = {
  'full-time': 'full-time roles',
  'b2b-contract': 'B2B contracts',
};

function joinAnd(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** "Available now for full-time roles and B2B contracts, from Valencia (CET)" */
export function availabilityLine(cv: Cv): string {
  const { availability, location } = cv.identity;
  const openTo = joinAnd(availability.openTo.map((o) => OPEN_TO_TEXT[o]));
  return `${STATUS_TEXT[availability.status]} for ${openTo}, from ${location.city} (${location.timezone})`;
}

const TIER_TEXT: Record<Tier, string> = {
  core: 'core skill',
  strong: 'strong skill',
  working: 'working knowledge',
};

export function tierLabel(tier: Tier): string {
  return TIER_TEXT[tier];
}

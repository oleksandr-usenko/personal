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

/** "Available now" */
export function statusText(cv: Cv): string {
  return STATUS_TEXT[cv.identity.availability.status];
}

function openToList(cv: Cv): string {
  return joinAnd(cv.identity.availability.openTo.map((o) => OPEN_TO_TEXT[o]));
}

/** "Full-time roles and B2B contracts" */
export function openToText(cv: Cv): string {
  const list = openToList(cv);
  return list.charAt(0).toUpperCase() + list.slice(1);
}

/** "Available now for full-time roles and B2B contracts" */
export function availabilityShort(cv: Cv): string {
  return `${statusText(cv)} for ${openToList(cv)}`;
}

/** "Available now for full-time roles and B2B contracts, from Valencia (CET)" */
export function availabilityLine(cv: Cv): string {
  const { location } = cv.identity;
  return `${availabilityShort(cv)}, from ${location.city} (${location.timezone})`;
}

const TIER_TEXT: Record<Tier, string> = {
  core: 'core skill',
  strong: 'strong skill',
  working: 'working knowledge',
};

export function tierLabel(tier: Tier): string {
  return TIER_TEXT[tier];
}

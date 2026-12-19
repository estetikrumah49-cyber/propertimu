// Dashboard rules (PRD FR-22). Pure, unit-testable.

/** "Most viewed" looks at this many calendar days (WIB), today included. */
export const TOP_VIEWED_DAYS = 30;
/** A draft untouched this long counts as "menggantung" (needs action). */
export const STALE_DRAFT_DAYS = 7;

const WIB_OFFSET_MS = 7 * 3600_000;
const DAY_MS = 86_400_000;

/**
 * First day of the "last N days" window as a DATE value (UTC midnight of that WIB
 * calendar day), matching how `listing_daily_stats.day` is stored.
 */
export function windowStartDay(now: Date, days: number): Date {
  const wibToday = Math.floor((now.getTime() + WIB_OFFSET_MS) / DAY_MS) * DAY_MS;
  return new Date(wibToday - (days - 1) * DAY_MS);
}

export function staleDraftCutoff(now: Date): Date {
  return new Date(now.getTime() - STALE_DRAFT_DAYS * DAY_MS);
}

/** "3 hari lalu" style age, in Indonesian. */
export function ageLabel(from: Date, now: Date): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - from.getTime()) / 60_000));
  if (minutes < 60) return `${Math.max(1, minutes)} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hari lalu`;
}

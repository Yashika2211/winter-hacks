import type { Freshness, LatLon, Report } from "./types";

export const HOUR_MS = 60 * 60 * 1000;
export const STALE_AFTER_HOURS = 6;
export const OLD_AFTER_HOURS = 12;
export const REPORT_TTL_HOURS = 6;
export const CLAIM_MINUTES = 60;

/** How old bed data is. Under 6 h fresh, 6-12 h stale (amber), over 12 h old (grey). */
export function freshness(updatedAt: string | Date, now: Date = new Date()): Freshness {
  const ageMs = now.getTime() - new Date(updatedAt).getTime();
  if (Number.isNaN(ageMs)) return "old";
  if (ageMs >= OLD_AFTER_HOURS * HOUR_MS) return "old";
  if (ageMs >= STALE_AFTER_HOURS * HOUR_MS) return "stale";
  return "fresh";
}

/** Age in whole minutes, never negative. */
export function ageMinutes(updatedAt: string | Date, now: Date = new Date()): number {
  const ms = now.getTime() - new Date(updatedAt).getTime();
  return Number.isNaN(ms) ? Infinity : Math.max(0, Math.floor(ms / 60000));
}

/** A report can be claimed when it is open, or its claim has run out without being resolved. */
export function claimable(report: Report, now: Date = new Date()): boolean {
  if (report.status === "resolved") return false;
  if (report.status === "open") return true;
  if (!report.claimedUntil) return true;
  return new Date(report.claimedUntil).getTime() <= now.getTime();
}

/** Reports older than 6 hours are no longer shown. */
export function reportExpired(report: Report, now: Date = new Date()): boolean {
  return now.getTime() - new Date(report.createdAt).getTime() >= REPORT_TTL_HOURS * HOUR_MS;
}

/** Volunteers see reports that are live: not expired, not resolved, not held by someone else. */
export function visibleToVolunteers(report: Report, now: Date = new Date()): boolean {
  return !reportExpired(report, now) && claimable(report, now);
}

/** Round to 3 decimals, about 110 m, so exact doorsteps are never stored. */
export function roundCoord(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function roundLatLon(p: LatLon): LatLon {
  return { lat: roundCoord(p.lat), lon: roundCoord(p.lon) };
}

/** Great-circle distance in metres. */
export function distanceM(a: LatLon, b: LatLon): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** New array, nearest first. Does not change the input. */
export function sortByDistance<T extends LatLon>(items: readonly T[], from: LatLon): T[] {
  return items
    .map((item) => ({ item, d: distanceM(from, item) }))
    .sort((x, y) => x.d - y.d)
    .map((x) => x.item);
}

export function formatDistance(m: number): { value: string; unit: "m" | "km" } {
  if (m < 1000) return { value: String(Math.max(10, Math.round(m / 10) * 10)), unit: "m" };
  return { value: (m / 1000).toFixed(m < 10000 ? 1 : 0), unit: "km" };
}

export function clampBeds(n: number, capacity: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(capacity, Math.round(n)));
}

export const REPORT_LIMIT = 3;
export const REPORT_WINDOW_MS = HOUR_MS;
export const REPORT_MIN_GAP_MS = 2 * 60 * 1000;

/**
 * Client-side rate limit per device: at most 3 reports an hour, 2 minutes apart.
 * Returns 0 when allowed, otherwise how many whole minutes to wait.
 * This is a courtesy check only; the backend must enforce its own limit.
 */
export function reportWaitMinutes(sentAt: readonly number[], nowMs: number): number {
  const recent = sentAt.filter((t) => nowMs - t < REPORT_WINDOW_MS).sort((a, b) => a - b);
  let waitMs = 0;
  const last = recent[recent.length - 1];
  if (last !== undefined) waitMs = Math.max(waitMs, REPORT_MIN_GAP_MS - (nowMs - last));
  if (recent.length >= REPORT_LIMIT) {
    const oldest = recent[recent.length - REPORT_LIMIT]!;
    waitMs = Math.max(waitMs, REPORT_WINDOW_MS - (nowMs - oldest));
  }
  return waitMs <= 0 ? 0 : Math.ceil(waitMs / 60000);
}

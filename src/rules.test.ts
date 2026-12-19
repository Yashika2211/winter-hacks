import { describe, expect, it } from "vitest";
import {
  ageMinutes, claimable, clampBeds, distanceM, formatDistance, freshness, reportExpired,
  reportWaitMinutes, roundCoord, roundLatLon, sortByDistance, visibleToVolunteers,
} from "./rules";
import type { Report } from "./types";

const now = new Date("2026-12-19T22:00:00Z");
const ago = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();
const report = (over: Partial<Report> = {}): Report => ({
  id: "r1", lat: 1, lon: 1, createdAt: ago(1), status: "open", ...over,
});

describe("freshness", () => {
  it("is fresh under 6 hours", () => {
    expect(freshness(ago(0), now)).toBe("fresh");
    expect(freshness(ago(5.99), now)).toBe("fresh");
  });
  it("is stale from 6 to 12 hours", () => {
    expect(freshness(ago(6), now)).toBe("stale");
    expect(freshness(ago(11.99), now)).toBe("stale");
  });
  it("is old from 12 hours", () => {
    expect(freshness(ago(12), now)).toBe("old");
    expect(freshness(ago(48), now)).toBe("old");
  });
  it("treats an invalid date as old", () => {
    expect(freshness("not a date", now)).toBe("old");
  });
  it("treats a clock slightly in the future as fresh", () => {
    expect(freshness(ago(-0.1), now)).toBe("fresh");
  });
});

describe("ageMinutes", () => {
  it("counts whole minutes and never goes negative", () => {
    expect(ageMinutes(ago(2), now)).toBe(120);
    expect(ageMinutes(ago(-1), now)).toBe(0);
  });
});

describe("claimable", () => {
  it("is true for open reports", () => {
    expect(claimable(report(), now)).toBe(true);
  });
  it("is false for an active claim", () => {
    const r = report({ status: "claimed", claimedUntil: new Date(now.getTime() + 60000).toISOString() });
    expect(claimable(r, now)).toBe(false);
  });
  it("is true once the claim has expired", () => {
    const r = report({ status: "claimed", claimedUntil: new Date(now.getTime() - 1).toISOString() });
    expect(claimable(r, now)).toBe(true);
  });
  it("is true at the exact expiry moment", () => {
    const r = report({ status: "claimed", claimedUntil: now.toISOString() });
    expect(claimable(r, now)).toBe(true);
  });
  it("is false for resolved reports", () => {
    expect(claimable(report({ status: "resolved", outcome: "helped" }), now)).toBe(false);
  });
  it("is true for claimed with no claimedUntil (defensive)", () => {
    expect(claimable(report({ status: "claimed" }), now)).toBe(true);
  });
});

describe("report expiry", () => {
  it("expires after 6 hours", () => {
    expect(reportExpired(report({ createdAt: ago(5.9) }), now)).toBe(false);
    expect(reportExpired(report({ createdAt: ago(6) }), now)).toBe(true);
  });
  it("hides expired reports from volunteers", () => {
    expect(visibleToVolunteers(report({ createdAt: ago(7) }), now)).toBe(false);
    expect(visibleToVolunteers(report({ createdAt: ago(1) }), now)).toBe(true);
  });
});

describe("coordinate rounding", () => {
  it("rounds to about 100 m (3 decimals)", () => {
    expect(roundCoord(28.613939)).toBe(28.614);
    expect(roundCoord(77.209021)).toBe(77.209);
  });
  it("rounds both axes", () => {
    expect(roundLatLon({ lat: 10.12349, lon: 20.98765 })).toEqual({ lat: 10.123, lon: 20.988 });
  });
  it("moves a point by at most about 80 m", () => {
    const p = { lat: 28.61394, lon: 77.20902 };
    expect(distanceM(p, roundLatLon(p))).toBeLessThan(100);
  });
});

describe("distance and sorting", () => {
  const here = { lat: 20, lon: 80 };
  it("is zero for the same point", () => {
    expect(distanceM(here, here)).toBe(0);
  });
  it("is about 111 km per degree of latitude", () => {
    expect(distanceM(here, { lat: 21, lon: 80 })).toBeGreaterThan(110000);
    expect(distanceM(here, { lat: 21, lon: 80 })).toBeLessThan(112000);
  });
  it("sorts nearest first without changing the input", () => {
    const items = [
      { id: "far", lat: 20.1, lon: 80 },
      { id: "near", lat: 20.001, lon: 80 },
      { id: "mid", lat: 20.01, lon: 80 },
    ];
    const copy = [...items];
    expect(sortByDistance(items, here).map((i) => i.id)).toEqual(["near", "mid", "far"]);
    expect(items).toEqual(copy);
  });
  it("handles an empty list", () => {
    expect(sortByDistance([], here)).toEqual([]);
  });
});

describe("formatDistance", () => {
  it("uses metres under 1 km", () => {
    expect(formatDistance(430)).toEqual({ value: "430", unit: "m" });
    expect(formatDistance(3)).toEqual({ value: "10", unit: "m" });
  });
  it("uses km from 1 km", () => {
    expect(formatDistance(1500)).toEqual({ value: "1.5", unit: "km" });
    expect(formatDistance(25000)).toEqual({ value: "25", unit: "km" });
  });
});

describe("clampBeds", () => {
  it("keeps beds between 0 and capacity", () => {
    expect(clampBeds(-3, 20)).toBe(0);
    expect(clampBeds(99, 20)).toBe(20);
    expect(clampBeds(7.6, 20)).toBe(8);
    expect(clampBeds(NaN, 20)).toBe(0);
  });
});

describe("reportWaitMinutes", () => {
  const t0 = now.getTime();
  const min = (m: number) => t0 - m * 60000;
  it("allows the first report", () => {
    expect(reportWaitMinutes([], t0)).toBe(0);
  });
  it("asks for a 2 minute gap", () => {
    expect(reportWaitMinutes([min(1)], t0)).toBe(1);
    expect(reportWaitMinutes([min(2)], t0)).toBe(0);
  });
  it("limits to 3 an hour and says when the oldest one ages out", () => {
    expect(reportWaitMinutes([min(50), min(30), min(10)], t0)).toBe(10);
  });
  it("ignores reports older than an hour", () => {
    expect(reportWaitMinutes([min(90), min(80), min(70)], t0)).toBe(0);
  });
});

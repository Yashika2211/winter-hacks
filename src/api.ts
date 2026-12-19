import { CITY_CENTER, seedReports, seedShelters } from "./mockData";
import { claimable, CLAIM_MINUTES, clampBeds, distanceM, reportExpired, roundLatLon } from "./rules";
import type { LatLon, Outcome, Report, Shelter } from "./types";

export type ApiErrorCode = "conflict" | "unauthorized" | "not_found" | "bad_request" | "network" | "server";

export class ApiError extends Error {
  constructor(public code: ApiErrorCode, public status: number, message?: string) {
    super(message ?? code);
    this.name = "ApiError";
  }
}

const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
export const isDemo = BASE === "";

/** Volunteer code lives in memory only. */
let volunteerCode = "";
export function setVolunteerCode(code: string): void {
  volunteerCode = code;
}
export function getVolunteerCode(): string {
  return volunteerCode;
}

/** Demo-only credentials, shown in the UI when running on mock data. */
export const DEMO_VOLUNTEER_CODE = "RAEN-DEMO";
export const DEMO_CARETAKER_PIN = "1234";

export const NOTE_MAX = 140;
export function cleanNote(note: string | undefined): string | undefined {
  const t = (note ?? "").replace(/\s+/g, " ").trim().slice(0, NOTE_MAX);
  return t === "" ? undefined : t;
}

export type NewReport = { lat: number; lon: number; note?: string };

export interface Api {
  getShelters(at: LatLon, radiusKm?: number): Promise<Shelter[]>;
  setBeds(id: string, bedsFree: number, pin: string): Promise<Shelter>;
  getReports(at: LatLon, radiusKm?: number): Promise<Report[]>;
  createReport(r: NewReport): Promise<{ id: string }>;
  claimReport(id: string): Promise<Report>;
  resolveReport(id: string, outcome: Outcome): Promise<Report>;
}

/* ---------------------------- real HTTP client ---------------------------- */

async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: {
        "content-type": "application/json",
        ...(volunteerCode ? { "x-volunteer-code": volunteerCode } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError("network", 0);
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const code: ApiErrorCode =
      res.status === 409 ? "conflict" : res.status === 401 || res.status === 403 ? "unauthorized"
      : res.status === 404 ? "not_found" : res.status === 400 ? "bad_request" : "server";
    throw new ApiError(code, res.status);
  }
  return (await res.json()) as T;
}

const q = (at: LatLon, radiusKm: number) => `lat=${at.lat}&lon=${at.lon}&radius=${radiusKm}`;

const httpApi: Api = {
  getShelters: (at, r = 25) => http<Shelter[]>(`/shelters?${q(at, r)}`),
  setBeds: (id, bedsFree, pin) =>
    http<Shelter>(`/shelters/${encodeURIComponent(id)}/beds`, { method: "POST", body: JSON.stringify({ bedsFree, pin }) }),
  getReports: (at, r = 25) => http<Report[]>(`/reports?${q(at, r)}`),
  createReport: (r) =>
    http<{ id: string }>(`/reports`, { method: "POST", body: JSON.stringify({ lat: r.lat, lon: r.lon, note: cleanNote(r.note) }) }),
  claimReport: (id) => http<Report>(`/reports/${encodeURIComponent(id)}/claim`, { method: "POST" }),
  resolveReport: (id, outcome) =>
    http<Report>(`/reports/${encodeURIComponent(id)}/resolve`, { method: "POST", body: JSON.stringify({ outcome }) }),
};

/* ------------------------------ in-memory mock ----------------------------- */

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

function createMockApi(): Api {
  let shelters = seedShelters();
  let reports = seedReports();
  let nextId = 100;
  const clone = <T,>(x: T): T => structuredClone(x);

  const needVolunteer = () => {
    if (volunteerCode !== DEMO_VOLUNTEER_CODE) throw new ApiError("unauthorized", 401);
  };
  const findReport = (id: string) => {
    const r = reports.find((x) => x.id === id);
    if (!r) throw new ApiError("not_found", 404);
    return r;
  };

  return {
    async getShelters(at, radiusKm = 25) {
      await delay();
      return clone(shelters.filter((s) => distanceM(at, s) <= radiusKm * 1000));
    },
    async setBeds(id, bedsFree, pin) {
      await delay();
      const s = shelters.find((x) => x.id === id);
      if (!s) throw new ApiError("not_found", 404);
      if (pin !== DEMO_CARETAKER_PIN) throw new ApiError("unauthorized", 401);
      s.bedsFree = clampBeds(bedsFree, s.capacity);
      s.updatedAt = new Date().toISOString();
      return clone(s);
    },
    async getReports(at, radiusKm = 25) {
      await delay();
      needVolunteer();
      const now = new Date();
      // Open reports, plus claimed ones (the app hides other people's active claims).
      return clone(
        reports.filter((r) => r.status !== "resolved" && !reportExpired(r, now) && distanceM(at, r) <= radiusKm * 1000),
      );
    },
    async createReport(r) {
      await delay();
      if (!Number.isFinite(r.lat) || !Number.isFinite(r.lon)) throw new ApiError("bad_request", 400);
      const p = roundLatLon(r);
      const id = `r${nextId++}`;
      reports.push({ id, lat: p.lat, lon: p.lon, note: cleanNote(r.note), createdAt: new Date().toISOString(), status: "open" });
      return { id };
    },
    async claimReport(id) {
      await delay();
      needVolunteer();
      const r = findReport(id);
      const now = new Date();
      if (!claimable(r, now)) throw new ApiError("conflict", 409);
      r.status = "claimed";
      r.claimedUntil = new Date(now.getTime() + CLAIM_MINUTES * 60000).toISOString();
      return clone(r);
    },
    async resolveReport(id, outcome) {
      await delay();
      needVolunteer();
      const r = findReport(id);
      r.status = "resolved";
      r.outcome = outcome;
      delete r.claimedUntil;
      return clone(r);
    },
  };
}

export const api: Api = isDemo ? createMockApi() : httpApi;
export { CITY_CENTER };

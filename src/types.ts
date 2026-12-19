export type Shelter = {
  id: string;
  name: string;
  nameHi: string;
  lat: number;
  lon: number;
  phone: string;
  address: string;
  capacity: number;
  bedsFree: number;
  updatedAt: string; // ISO time
  sourceUrl?: string;
  verified: boolean;
};

export type ReportStatus = "open" | "claimed" | "resolved";
export type Outcome = "helped" | "not_found";

export type Report = {
  id: string;
  lat: number;
  lon: number;
  note?: string;
  createdAt: string; // ISO time
  status: ReportStatus;
  claimedUntil?: string; // ISO time
  outcome?: Outcome;
};

export type Freshness = "fresh" | "stale" | "old";

export type LatLon = { lat: number; lon: number };

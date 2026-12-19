import type { Report, Shelter } from "./types";

/**
 * SAMPLE DATA. "Sampleganj" is a fictional city. None of these shelters,
 * addresses or phone numbers exist. Real shelters are added later from
 * official lists, each with a source link, and only then marked verified.
 */
export const CITY_CENTER = { lat: 26.85, lon: 80.95 };
export const CITY_NAME = "Sampleganj";

const hoursAgo = (h: number, now: Date) => new Date(now.getTime() - h * 3600_000).toISOString();

export function seedShelters(now: Date = new Date()): Shelter[] {
  return [
    {
      id: "s1", name: "SAMPLE Station Road Raen Basera", nameHi: "नमूना स्टेशन रोड रैन बसेरा",
      lat: 26.8535, lon: 80.9482, phone: "+910000000001", address: "SAMPLE: near Sampleganj bus stand",
      capacity: 40, bedsFree: 12, updatedAt: hoursAgo(2, now), verified: false,
    },
    {
      id: "s2", name: "SAMPLE Clock Tower Shelter", nameHi: "नमूना घंटाघर आश्रय",
      lat: 26.8462, lon: 80.9561, phone: "+910000000002", address: "SAMPLE: Clock Tower chowk",
      capacity: 30, bedsFree: 4, updatedAt: hoursAgo(7, now), verified: false,
    },
    {
      id: "s3", name: "SAMPLE Mandi Gate Raen Basera", nameHi: "नमूना मंडी गेट रैन बसेरा",
      lat: 26.8601, lon: 80.9433, phone: "+910000000003", address: "SAMPLE: opposite the grain market",
      capacity: 25, bedsFree: 0, updatedAt: hoursAgo(1, now), verified: false,
    },
    {
      id: "s4", name: "SAMPLE Riverside Night Shelter", nameHi: "नमूना नदी किनारा रैन बसेरा",
      lat: 26.8389, lon: 80.9385, phone: "+910000000004", address: "SAMPLE: riverside ghat road",
      capacity: 50, bedsFree: 21, updatedAt: hoursAgo(14, now), verified: false,
    },
    {
      id: "s5", name: "SAMPLE Hospital Gate Shelter", nameHi: "नमूना अस्पताल गेट आश्रय",
      lat: 26.8715, lon: 80.9702, phone: "+910000000005", address: "SAMPLE: beside the district hospital",
      capacity: 20, bedsFree: 8, updatedAt: hoursAgo(0.5, now), verified: false,
    },
  ];
}

export function seedReports(now: Date = new Date()): Report[] {
  return [
    { id: "r1", lat: 26.851, lon: 80.949, note: "near the bus stand, 2 people", createdAt: hoursAgo(0.5, now), status: "open" },
    { id: "r2", lat: 26.847, lon: 80.955, note: "under the clock tower, one elderly person", createdAt: hoursAgo(1.5, now), status: "open" },
    { id: "r3", lat: 26.858, lon: 80.944, createdAt: hoursAgo(3, now), status: "open" },
    { id: "r4", lat: 26.841, lon: 80.94, note: "ghat steps, 3 people", createdAt: hoursAgo(4, now), status: "open" },
  ];
}

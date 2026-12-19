import { beforeEach, describe, expect, it } from "vitest";
import { api, ApiError, cleanNote, DEMO_CARETAKER_PIN, DEMO_VOLUNTEER_CODE, isDemo, setVolunteerCode } from "./api";
import { CITY_CENTER } from "./mockData";

beforeEach(() => setVolunteerCode(DEMO_VOLUNTEER_CODE));

describe("mock api", () => {
  it("runs in demo mode without VITE_API_URL", () => {
    expect(isDemo).toBe(true);
  });

  it("returns five sample shelters", async () => {
    expect(await api.getShelters(CITY_CENTER)).toHaveLength(5);
  });

  it("requires the volunteer code to list reports", async () => {
    setVolunteerCode("wrong");
    await expect(api.getReports(CITY_CENTER)).rejects.toMatchObject({ code: "unauthorized" });
  });

  it("rounds report coordinates and trims the note", async () => {
    const { id } = await api.createReport({ lat: 26.851234, lon: 80.949876, note: "  near   the stop  " });
    const r = (await api.getReports(CITY_CENTER)).find((x) => x.id === id);
    expect(r).toMatchObject({ lat: 26.851, lon: 80.95, note: "near the stop", status: "open" });
  });

  it("lets only one volunteer claim a report (409 for the second)", async () => {
    const { id } = await api.createReport({ lat: 26.85, lon: 80.95 });
    const claimed = await api.claimReport(id);
    expect(claimed.status).toBe("claimed");
    expect(new Date(claimed.claimedUntil!).getTime() - Date.now()).toBeGreaterThan(59 * 60000);
    await expect(api.claimReport(id)).rejects.toMatchObject({ code: "conflict", status: 409 });
  });

  it("resolves a report and removes it from the list", async () => {
    const { id } = await api.createReport({ lat: 26.85, lon: 80.95 });
    await api.claimReport(id);
    const done = await api.resolveReport(id, "helped");
    expect(done).toMatchObject({ status: "resolved", outcome: "helped" });
    expect((await api.getReports(CITY_CENTER)).some((r) => r.id === id)).toBe(false);
  });

  it("rejects a wrong caretaker PIN and accepts the right one", async () => {
    await expect(api.setBeds("s1", 5, "0000")).rejects.toBeInstanceOf(ApiError);
    const s = await api.setBeds("s1", 5, DEMO_CARETAKER_PIN);
    expect(s.bedsFree).toBe(5);
    expect(Date.now() - new Date(s.updatedAt).getTime()).toBeLessThan(5000);
  });

  it("never lets beds exceed capacity", async () => {
    const s = await api.setBeds("s3", 999, DEMO_CARETAKER_PIN);
    expect(s.bedsFree).toBe(s.capacity);
  });
});

describe("cleanNote", () => {
  it("returns undefined for blank notes and caps length", () => {
    expect(cleanNote("   ")).toBeUndefined();
    expect(cleanNote("a".repeat(500))).toHaveLength(140);
  });
});

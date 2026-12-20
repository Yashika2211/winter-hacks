import { beforeEach, describe, expect, it } from "vitest";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { makeHandler, pinHash, sha256 } from "../src/handler";
import { MemoryStore } from "../src/store";

const CODE = "team-secret";
const T0 = new Date("2026-12-19T22:00:00Z");
let now = T0;
let store: MemoryStore;
let call: ReturnType<typeof makeHandler>;

beforeEach(() => {
  now = T0;
  store = new MemoryStore();
  store.shelters.set("s1", {
    id: "s1", name: "SAMPLE A", nameHi: "नमूना", lat: 26.85, lon: 80.95, phone: "+910000000001",
    address: "SAMPLE", capacity: 20, bedsFree: 5, updatedAt: T0.toISOString(), verified: false, pinHash: pinHash("s1", "4321"),
  });
  call = makeHandler({ store, volunteerCodeSha256: sha256(CODE), allowedOrigin: "*", now: () => now });
});

function ev(method: string, path: string, opts: { q?: Record<string, string>; body?: unknown; code?: string } = {}): APIGatewayProxyEventV2 {
  return {
    rawPath: path, queryStringParameters: opts.q, body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    headers: opts.code ? { "x-volunteer-code": opts.code } : {}, isBase64Encoded: false,
    requestContext: { http: { method } },
  } as unknown as APIGatewayProxyEventV2;
}
const run = async (e: APIGatewayProxyEventV2) => {
  const r = (await call(e)) as { statusCode: number; body: string };
  return { status: r.statusCode, data: r.body ? JSON.parse(r.body) : null };
};
const near = { lat: "26.85", lon: "80.95", radius: "10" };

describe("shelters", () => {
  it("lists nearby shelters without the PIN hash", async () => {
    const { status, data } = await run(ev("GET", "/shelters", { q: near }));
    expect(status).toBe(200);
    expect(data).toHaveLength(1);
    expect(JSON.stringify(data)).not.toContain("pinHash");
  });
  it("excludes shelters outside the radius and rejects bad queries", async () => {
    expect((await run(ev("GET", "/shelters", { q: { lat: "10", lon: "10" } }))).data).toHaveLength(0);
    expect((await run(ev("GET", "/shelters", { q: { lat: "abc", lon: "1" } }))).status).toBe(400);
  });
  it("updates beds with the right PIN, clamps to capacity and stamps the time", async () => {
    now = new Date(T0.getTime() + 3600_000);
    const { status, data } = await run(ev("POST", "/shelters/s1/beds", { body: { bedsFree: 99, pin: "4321" } }));
    expect(status).toBe(200);
    expect(data.bedsFree).toBe(20);
    expect(data.updatedAt).toBe(now.toISOString());
    expect(data.pinHash).toBeUndefined();
  });
  it("rejects a wrong PIN and unknown shelter, and leaves the count alone", async () => {
    expect((await run(ev("POST", "/shelters/s1/beds", { body: { bedsFree: 1, pin: "0000" } }))).status).toBe(401);
    expect((await run(ev("POST", "/shelters/nope/beds", { body: { bedsFree: 1, pin: "4321" } }))).status).toBe(404);
    expect(store.shelters.get("s1")!.bedsFree).toBe(5);
  });
  it("rejects a non-numeric bed count", async () => {
    expect((await run(ev("POST", "/shelters/s1/beds", { body: { bedsFree: "7", pin: "4321" } }))).status).toBe(400);
  });
});

describe("reports", () => {
  const create = (body: unknown) => run(ev("POST", "/reports", { body }));

  it("creates a report without login, rounds coordinates, sets a 6 hour TTL", async () => {
    const { status, data } = await create({ lat: 26.851234, lon: 80.949876, note: "  near   the stop " });
    expect(status).toBe(201);
    const saved = store.reports.get(data.id)!;
    expect(saved).toMatchObject({ lat: 26.851, lon: 80.95, note: "near the stop", status: "open" });
    expect(saved.expiresAt).toBe(Math.floor(T0.getTime() / 1000) + 6 * 3600);
  });
  it("rejects invalid coordinates and caps the note", async () => {
    expect((await create({ lat: 200, lon: 1 })).status).toBe(400);
    expect((await create({ lat: "1", lon: 1 })).status).toBe(400);
    const { data } = await create({ lat: 26.85, lon: 80.95, note: "x".repeat(500) });
    expect(store.reports.get(data.id)!.note).toHaveLength(140);
  });
  it("keeps user text as data: it is stored and returned verbatim, never interpreted", async () => {
    const { data } = await create({ lat: 26.85, lon: 80.95, note: "<script>alert(1)</script>" });
    const list = await run(ev("GET", "/reports", { q: near, code: CODE }));
    expect(list.data.find((r: { id: string }) => r.id === data.id).note).toBe("<script>alert(1)</script>");
  });
  it("needs the volunteer code to list, claim or resolve", async () => {
    const { data } = await create({ lat: 26.85, lon: 80.95 });
    expect((await run(ev("GET", "/reports", { q: near }))).status).toBe(401);
    expect((await run(ev("GET", "/reports", { q: near, code: "wrong" }))).status).toBe(401);
    expect((await run(ev("POST", `/reports/${data.id}/claim`))).status).toBe(401);
    expect((await run(ev("POST", `/reports/${data.id}/resolve`, { body: { outcome: "helped" } }))).status).toBe(401);
  });
  it("lets one volunteer claim; the second gets 409; the claim runs out after 60 minutes", async () => {
    const { data } = await create({ lat: 26.85, lon: 80.95 });
    const first = await run(ev("POST", `/reports/${data.id}/claim`, { code: CODE }));
    expect(first.status).toBe(200);
    expect(first.data.claimedUntil).toBe(new Date(T0.getTime() + 3600_000).toISOString());
    expect((await run(ev("POST", `/reports/${data.id}/claim`, { code: CODE }))).status).toBe(409);
    now = new Date(T0.getTime() + 61 * 60000);
    expect((await run(ev("POST", `/reports/${data.id}/claim`, { code: CODE }))).status).toBe(200);
  });
  it("resolves and then hides the report; rejects a bad outcome; 404 for unknown ids", async () => {
    const { data } = await create({ lat: 26.85, lon: 80.95 });
    await run(ev("POST", `/reports/${data.id}/claim`, { code: CODE }));
    expect((await run(ev("POST", `/reports/${data.id}/resolve`, { code: CODE, body: { outcome: "maybe" } }))).status).toBe(400);
    const res = await run(ev("POST", `/reports/${data.id}/resolve`, { code: CODE, body: { outcome: "not_found" } }));
    expect(res.data).toMatchObject({ status: "resolved", outcome: "not_found" });
    expect((await run(ev("GET", "/reports", { q: near, code: CODE }))).data).toHaveLength(0);
    expect((await run(ev("POST", `/reports/zzz/claim`, { code: CODE }))).status).toBe(404);
    expect((await run(ev("POST", `/reports/${data.id}/claim`, { code: CODE }))).status).toBe(409);
  });
  it("hides reports older than 6 hours even before DynamoDB deletes them", async () => {
    await create({ lat: 26.85, lon: 80.95 });
    now = new Date(T0.getTime() + 6 * 3600_000);
    expect((await run(ev("GET", "/reports", { q: near, code: CODE }))).data).toHaveLength(0);
  });
});

describe("misc", () => {
  it("answers CORS preflight, 404s unknown routes, returns no-store", async () => {
    expect((await run(ev("OPTIONS", "/reports"))).status).toBe(204);
    expect((await run(ev("GET", "/nothing"))).status).toBe(404);
    const r = (await call(ev("GET", "/shelters", { q: near }))) as { headers: Record<string, string> };
    expect(r.headers["cache-control"]).toBe("no-store");
  });
  it("returns 400 for malformed JSON", async () => {
    const e = ev("POST", "/reports");
    e.body = "{nope";
    expect((await run(e)).status).toBe(400);
  });
});

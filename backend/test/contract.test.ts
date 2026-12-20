import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { makeHandler, pinHash, sha256 } from "../src/handler";
import { MemoryStore } from "../src/store";

/**
 * Runs the FRONTEND's real HTTP client (src/api.ts, with VITE_API_URL set) against the backend handler
 * served over a local HTTP socket. Proves the two halves agree on paths, headers, bodies and status codes.
 */
const CODE = "team-code-123";
let server: Server;
let front: typeof import("../../src/api");

beforeAll(async () => {
  const store = new MemoryStore();
  store.shelters.set("s1", {
    id: "s1", name: "SAMPLE", nameHi: "नमूना", lat: 26.85, lon: 80.95, phone: "+910000000001", address: "SAMPLE",
    capacity: 10, bedsFree: 3, updatedAt: new Date().toISOString(), verified: false, pinHash: pinHash("s1", "9876"),
  });
  const handler = makeHandler({ store, volunteerCodeSha256: sha256(CODE), allowedOrigin: "*" });

  server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const url = new URL(req.url ?? "/", "http://x");
    const event = {
      rawPath: url.pathname,
      queryStringParameters: Object.fromEntries(url.searchParams),
      headers: Object.fromEntries(Object.entries(req.headers).map(([k, v]) => [k, String(v)])),
      body: chunks.length ? Buffer.concat(chunks).toString("utf8") : undefined,
      isBase64Encoded: false,
      requestContext: { http: { method: req.method } },
    } as unknown as APIGatewayProxyEventV2;
    const out = (await handler(event)) as { statusCode: number; headers: Record<string, string>; body: string };
    res.writeHead(out.statusCode, out.headers).end(out.body);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  vi.stubEnv("VITE_API_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.resetModules();
  front = await import("../../src/api");
});

afterAll(() => {
  server.close();
  vi.unstubAllEnvs();
});

const here = { lat: 26.85, lon: 80.95 };

describe("frontend client against backend handler", () => {
  it("is using the real client, not the mock", () => {
    expect(front.isDemo).toBe(false);
  });
  it("lists shelters", async () => {
    const list = await front.api.getShelters(here, 10);
    expect(list).toHaveLength(1);
    expect(list[0]).not.toHaveProperty("pinHash");
  });
  it("updates beds: wrong PIN is 'unauthorized', right PIN works", async () => {
    await expect(front.api.setBeds("s1", 5, "0000")).rejects.toMatchObject({ code: "unauthorized" });
    expect((await front.api.setBeds("s1", 7, "9876")).bedsFree).toBe(7);
    await expect(front.api.setBeds("nope", 1, "9876")).rejects.toMatchObject({ code: "not_found" });
  });
  it("report, claim, conflict, resolve journey", async () => {
    const { id } = await front.api.createReport({ lat: 26.85123, lon: 80.95123, note: "near the bus stand" });
    front.setVolunteerCode("wrong");
    await expect(front.api.getReports(here)).rejects.toMatchObject({ code: "unauthorized" });
    front.setVolunteerCode(CODE);
    const open = await front.api.getReports(here);
    expect(open.find((r) => r.id === id)).toMatchObject({ lat: 26.851, lon: 80.951, status: "open" });
    expect((await front.api.claimReport(id)).status).toBe("claimed");
    await expect(front.api.claimReport(id)).rejects.toMatchObject({ code: "conflict", status: 409 });
    expect(await front.api.resolveReport(id, "helped")).toMatchObject({ status: "resolved", outcome: "helped" });
    expect((await front.api.getReports(here)).some((r) => r.id === id)).toBe(false);
  });
  it("maps a dead server to a 'network' error", async () => {
    const dead = createServer();
    await new Promise<void>((r) => dead.listen(0, "127.0.0.1", r));
    const port = (dead.address() as AddressInfo).port;
    dead.close();
    vi.stubEnv("VITE_API_URL", `http://127.0.0.1:${port}`);
    vi.resetModules();
    const f = await import("../../src/api");
    await expect(f.api.getShelters(here)).rejects.toMatchObject({ code: "network" });
  });
});

import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { clampBeds, CLAIM_MINUTES, distanceM, reportExpired, REPORT_TTL_HOURS, roundLatLon } from "../../src/rules";
import type { Outcome, Report, Shelter } from "../../src/types";
import { DynamoStore, type ShelterRecord, type Store, type StoredReport } from "./store";

export type Deps = { store: Store; volunteerCodeSha256: string; allowedOrigin: string; now?: () => Date };

const NOTE_MAX = 140;
const MAX_RADIUS_KM = 50;

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
/** Hash of a shelter PIN. Salted with the shelter id so equal PINs do not look equal. */
export const pinHash = (shelterId: string, pin: string) => sha256(`${shelterId}:${pin}`);

function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex"), y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

const json = (status: number, body: unknown, origin: string): APIGatewayProxyResultV2 => ({
  statusCode: status,
  headers: {
    "content-type": "application/json",
    "access-control-allow-origin": origin,
    "access-control-allow-headers": "content-type,x-volunteer-code",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "cache-control": "no-store",
  },
  body: JSON.stringify(body),
});

const publicShelter = ({ pinHash: _p, ...s }: ShelterRecord): Shelter => s;

function readBody(event: APIGatewayProxyEventV2): Record<string, unknown> | null {
  if (!event.body) return {};
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body;
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function geoQuery(event: APIGatewayProxyEventV2): { lat: number; lon: number; radiusKm: number } | null {
  const q = event.queryStringParameters ?? {};
  const lat = Number(q.lat), lon = Number(q.lon), radius = q.radius === undefined ? 25 : Number(q.radius);
  if (![lat, lon, radius].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || radius <= 0) return null;
  return { lat, lon, radiusKm: Math.min(radius, MAX_RADIUS_KM) };
}

export function cleanNote(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.replace(/\s+/g, " ").trim().slice(0, NOTE_MAX);
  return t === "" ? undefined : t;
}

export function makeHandler(deps: Deps) {
  const { store, volunteerCodeSha256, allowedOrigin } = deps;
  const clock = deps.now ?? (() => new Date());
  const reply = (s: number, b: unknown) => json(s, b, allowedOrigin);
  const isVolunteer = (e: APIGatewayProxyEventV2) => {
    const code = e.headers?.["x-volunteer-code"];
    return typeof code === "string" && code !== "" && safeEqualHex(sha256(code), volunteerCodeSha256);
  };

  return async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
    const method = event.requestContext.http.method;
    const path = event.rawPath.replace(/\/+$/, "") || "/";
    try {
      if (method === "OPTIONS") return reply(204, "");

      if (method === "GET" && path === "/shelters") {
        const g = geoQuery(event);
        if (!g) return reply(400, { error: "bad_request" });
        const list = (await store.listShelters()).filter((s) => distanceM(g, s) <= g.radiusKm * 1000);
        return reply(200, list.map(publicShelter));
      }

      const beds = path.match(/^\/shelters\/([^/]+)\/beds$/);
      if (method === "POST" && beds) {
        const id = decodeURIComponent(beds[1]!);
        const body = readBody(event);
        if (!body || typeof body.pin !== "string" || typeof body.bedsFree !== "number" || !Number.isFinite(body.bedsFree)) {
          return reply(400, { error: "bad_request" });
        }
        const shelter = await store.getShelter(id);
        if (!shelter) return reply(404, { error: "not_found" });
        if (!safeEqualHex(pinHash(id, body.pin), shelter.pinHash)) return reply(401, { error: "unauthorized" });
        const updated = await store.setBeds(id, clampBeds(body.bedsFree, shelter.capacity), clock().toISOString());
        return updated ? reply(200, publicShelter(updated)) : reply(404, { error: "not_found" });
      }

      if (method === "GET" && path === "/reports") {
        if (!isVolunteer(event)) return reply(401, { error: "unauthorized" });
        const g = geoQuery(event);
        if (!g) return reply(400, { error: "bad_request" });
        const now = clock();
        const list = (await store.listReports())
          .filter((r) => r.status !== "resolved" && !reportExpired(r, now) && distanceM(g, r) <= g.radiusKm * 1000)
          .map(({ expiresAt: _e, ...r }): Report => r);
        return reply(200, list);
      }

      if (method === "POST" && path === "/reports") {
        const body = readBody(event);
        const lat = body?.lat, lon = body?.lon;
        if (!body || typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon) ||
            Math.abs(lat) > 90 || Math.abs(lon) > 180) return reply(400, { error: "bad_request" });
        const now = clock();
        const p = roundLatLon({ lat, lon }); // about 100 m, before anything is stored
        const report: StoredReport = {
          id: randomUUID(), lat: p.lat, lon: p.lon, note: cleanNote(body.note),
          createdAt: now.toISOString(), status: "open",
          expiresAt: Math.floor(now.getTime() / 1000) + REPORT_TTL_HOURS * 3600,
        };
        await store.putReport(report);
        return reply(201, { id: report.id });
      }

      const claim = path.match(/^\/reports\/([^/]+)\/claim$/);
      if (method === "POST" && claim) {
        if (!isVolunteer(event)) return reply(401, { error: "unauthorized" });
        const now = clock();
        const res = await store.claim(decodeURIComponent(claim[1]!), now.toISOString(), new Date(now.getTime() + CLAIM_MINUTES * 60000).toISOString());
        if (res.kind === "ok") return reply(200, res.report);
        return res.kind === "conflict" ? reply(409, { error: "conflict" }) : reply(404, { error: "not_found" });
      }

      const resolve = path.match(/^\/reports\/([^/]+)\/resolve$/);
      if (method === "POST" && resolve) {
        if (!isVolunteer(event)) return reply(401, { error: "unauthorized" });
        const body = readBody(event);
        const outcome = body?.outcome;
        if (outcome !== "helped" && outcome !== "not_found") return reply(400, { error: "bad_request" });
        const r = await store.resolve(decodeURIComponent(resolve[1]!), outcome as Outcome);
        return r ? reply(200, r) : reply(404, { error: "not_found" });
      }

      return reply(404, { error: "not_found" });
    } catch (err) {
      console.error("unhandled", err instanceof Error ? err.message : "error"); // never log request bodies or locations
      return reply(500, { error: "server" });
    }
  };
}

/** Lambda entry point. */
let cached: ReturnType<typeof makeHandler> | undefined;
export const handler = (event: APIGatewayProxyEventV2) => {
  cached ??= makeHandler({
    store: new DynamoStore(process.env.SHELTERS_TABLE!, process.env.REPORTS_TABLE!),
    volunteerCodeSha256: process.env.VOLUNTEER_CODE_SHA256!,
    allowedOrigin: process.env.ALLOWED_ORIGIN ?? "*",
  });
  return cached(event);
};

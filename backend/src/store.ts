import { ConditionalCheckFailedException, DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import type { Outcome, Report, Shelter } from "../../src/types";

/** A shelter as stored. pinHash never leaves the backend. */
export type ShelterRecord = Shelter & { pinHash: string };
export type StoredReport = Report & { expiresAt: number }; // epoch seconds, DynamoDB TTL

export type ClaimResult = { kind: "ok"; report: Report } | { kind: "conflict" } | { kind: "not_found" };

export interface Store {
  listShelters(): Promise<ShelterRecord[]>;
  getShelter(id: string): Promise<ShelterRecord | null>;
  setBeds(id: string, bedsFree: number, updatedAt: string): Promise<ShelterRecord | null>;
  listReports(): Promise<StoredReport[]>;
  putReport(r: StoredReport): Promise<void>;
  /** Atomic: succeeds only when the report is open, or its claim has run out. */
  claim(id: string, nowIso: string, untilIso: string): Promise<ClaimResult>;
  resolve(id: string, outcome: Outcome): Promise<Report | null>;
}

const strip = ({ expiresAt: _e, ...r }: StoredReport): Report => r;

export class MemoryStore implements Store {
  shelters = new Map<string, ShelterRecord>();
  reports = new Map<string, StoredReport>();
  async listShelters() { return [...this.shelters.values()].map((s) => ({ ...s })); }
  async getShelter(id: string) { const s = this.shelters.get(id); return s ? { ...s } : null; }
  async setBeds(id: string, bedsFree: number, updatedAt: string) {
    const s = this.shelters.get(id);
    if (!s) return null;
    s.bedsFree = bedsFree; s.updatedAt = updatedAt;
    return { ...s };
  }
  async listReports() { return [...this.reports.values()].map((r) => ({ ...r })); }
  async putReport(r: StoredReport) { this.reports.set(r.id, { ...r }); }
  async claim(id: string, nowIso: string, untilIso: string): Promise<ClaimResult> {
    const r = this.reports.get(id);
    if (!r) return { kind: "not_found" };
    const free = r.status === "open" || (r.status === "claimed" && (r.claimedUntil ?? "") <= nowIso);
    if (!free) return { kind: "conflict" };
    r.status = "claimed"; r.claimedUntil = untilIso;
    return { kind: "ok", report: strip(r) };
  }
  async resolve(id: string, outcome: Outcome) {
    const r = this.reports.get(id);
    if (!r) return null;
    r.status = "resolved"; r.outcome = outcome; delete r.claimedUntil;
    return strip(r);
  }
}

export class DynamoStore implements Store {
  private db: DynamoDBDocumentClient;
  constructor(private sheltersTable: string, private reportsTable: string, client = new DynamoDBClient({})) {
    this.db = DynamoDBDocumentClient.from(client, { marshallOptions: { removeUndefinedValues: true } });
  }

  // Scan is fine for hundreds of shelters and a few hundred live reports. See README for the geohash upgrade path.
  private async scanAll<T>(table: string): Promise<T[]> {
    const out: T[] = [];
    let key: Record<string, unknown> | undefined;
    do {
      const res = await this.db.send(new ScanCommand({ TableName: table, ExclusiveStartKey: key }));
      out.push(...((res.Items ?? []) as T[]));
      key = res.LastEvaluatedKey;
    } while (key);
    return out;
  }

  listShelters() { return this.scanAll<ShelterRecord>(this.sheltersTable); }
  async getShelter(id: string) {
    const r = await this.db.send(new GetCommand({ TableName: this.sheltersTable, Key: { id } }));
    return (r.Item as ShelterRecord | undefined) ?? null;
  }
  async setBeds(id: string, bedsFree: number, updatedAt: string) {
    try {
      const r = await this.db.send(new UpdateCommand({
        TableName: this.sheltersTable, Key: { id },
        UpdateExpression: "SET bedsFree = :b, updatedAt = :u",
        ConditionExpression: "attribute_exists(id)",
        ExpressionAttributeValues: { ":b": bedsFree, ":u": updatedAt },
        ReturnValues: "ALL_NEW",
      }));
      return r.Attributes as ShelterRecord;
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return null;
      throw e;
    }
  }
  listReports() { return this.scanAll<StoredReport>(this.reportsTable); }
  async putReport(r: StoredReport) {
    await this.db.send(new PutCommand({ TableName: this.reportsTable, Item: r }));
  }
  async claim(id: string, nowIso: string, untilIso: string): Promise<ClaimResult> {
    try {
      const r = await this.db.send(new UpdateCommand({
        TableName: this.reportsTable, Key: { id },
        UpdateExpression: "SET #s = :claimed, claimedUntil = :until",
        ConditionExpression: "attribute_exists(id) AND (#s = :open OR (#s = :claimed AND claimedUntil <= :now))",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":claimed": "claimed", ":open": "open", ":until": untilIso, ":now": nowIso },
        ReturnValues: "ALL_NEW",
      }));
      return { kind: "ok", report: strip(r.Attributes as StoredReport) };
    } catch (e) {
      if (!(e instanceof ConditionalCheckFailedException)) throw e;
      // Either it does not exist or someone else holds it.
      const exists = await this.db.send(new GetCommand({ TableName: this.reportsTable, Key: { id } }));
      return { kind: exists.Item ? "conflict" : "not_found" };
    }
  }
  async resolve(id: string, outcome: Outcome) {
    try {
      const r = await this.db.send(new UpdateCommand({
        TableName: this.reportsTable, Key: { id },
        UpdateExpression: "SET #s = :resolved, outcome = :o REMOVE claimedUntil",
        ConditionExpression: "attribute_exists(id)",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":resolved": "resolved", ":o": outcome },
        ReturnValues: "ALL_NEW",
      }));
      return strip(r.Attributes as StoredReport);
    } catch (e) {
      if (e instanceof ConditionalCheckFailedException) return null;
      throw e;
    }
  }
}

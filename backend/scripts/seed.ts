/**
 * Load shelters into DynamoDB. Each entry has a plain "pin" in the JSON file; only its hash is stored.
 *   npx tsx scripts/seed.ts <SheltersTableName> data/shelters.json
 * Real shelters must carry a sourceUrl and only then "verified": true. Delete the PINs from the file afterwards.
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { readFileSync } from "node:fs";
import { pinHash } from "../src/handler";

const [table, file] = process.argv.slice(2);
if (!table || !file) throw new Error("usage: seed.ts <table> <file.json>");

type Input = { id: string; pin: string; verified?: boolean; sourceUrl?: string; capacity: number; bedsFree?: number } & Record<string, unknown>;
const rows = JSON.parse(readFileSync(file, "utf8")) as Input[];

const items = rows.map(({ pin, ...s }) => {
  if (!pin || pin.length < 4) throw new Error(`shelter ${s.id}: PIN must be at least 4 characters`);
  if (s.verified && !s.sourceUrl) throw new Error(`shelter ${s.id}: verified shelters need a sourceUrl`);
  return { ...s, verified: s.verified ?? false, bedsFree: s.bedsFree ?? 0, updatedAt: new Date().toISOString(), pinHash: pinHash(s.id, pin) };
});

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });
for (let i = 0; i < items.length; i += 25) {
  await db.send(new BatchWriteCommand({ RequestItems: { [table]: items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } })) } }));
}
console.log(`wrote ${items.length} shelters to ${table}`);

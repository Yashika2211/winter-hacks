import { describe, expect, it } from "vitest";
import { bedsLabel, dictionaries, formatAgo, translate, type Key } from "./i18n";

const keys = Object.keys(dictionaries.en) as Key[];
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

describe("i18n", () => {
  it("has a non-empty Hindi string for every English key", () => {
    for (const k of keys) expect(dictionaries.hi[k]?.trim(), k).toBeTruthy();
  });
  it("uses the same placeholders in both languages", () => {
    for (const k of keys) expect(placeholders(dictionaries.hi[k]), k).toBe(placeholders(dictionaries.en[k]));
  });
  it("fills in variables", () => {
    expect(translate("en", "shelter.bedsFree.other", { n: 12 })).toBe("12 beds free");
    expect(translate("hi", "shelter.bedsFree.other", { n: 12 })).toBe("12 बिस्तर खाली");
  });
  it("labels beds and ages", () => {
    const t = (k: Key, v?: Record<string, string | number>) => translate("en", k, v);
    expect(bedsLabel(t, 0)).toBe("Full");
    expect(bedsLabel(t, 1)).toBe("1 bed free");
    expect(formatAgo(t, 0)).toBe("just now");
    expect(formatAgo(t, 120)).toBe("2 h ago");
    expect(formatAgo(t, 59)).toBe("59 min ago");
    expect(formatAgo(t, 60 * 50)).toBe("2 d ago");
  });
});

import { describe, expect, it } from "vitest";

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

// [foreground, background, label]. Values mirror src/styles/tokens.css. AA needs 4.5 for text.
const dark: [string, string, string][] = [
  ["#fff8ec", "#141b3a", "text on bg"],
  ["#fff8ec", "#232c57", "text on card"],
  ["#aeb6d3", "#141b3a", "muted on bg"],
  ["#aeb6d3", "#232c57", "muted on card"],
  ["#f6a91b", "#232c57", "marigold text on card"],
  ["#f6a91b", "#141b3a", "marigold text on bg"],
  ["#141b3a", "#f6a91b", "primary button"],
  ["#fff8ec", "#d1332e", "report button"],
  ["#ffc857", "#232c57", "stale (amber) on card"],
  ["#9aa3c4", "#232c57", "old (grey) on card"],
  ["#141b3a", "#fff8ec", "emergency button"],
];
const light: [string, string, string][] = [
  ["#141b3a", "#fff8ec", "text on bg"],
  ["#141b3a", "#ffffff", "text on card"],
  ["#3f4879", "#fff8ec", "muted on bg"],
  ["#3f4879", "#ffffff", "muted on card"],
  ["#7a4b00", "#ffffff", "accent text on card"],
  ["#7a4b00", "#fff8ec", "accent text on bg"],
  ["#8a5a00", "#ffffff", "stale (amber) on card"],
  ["#4f5780", "#ffffff", "old (grey) on card"],
];

describe("WCAG AA contrast (4.5:1)", () => {
  for (const [name, pairs] of [["dark", dark], ["light", light]] as const) {
    for (const [fg, bg, label] of pairs) {
      it(`${name}: ${label}`, () => {
        expect(ratio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

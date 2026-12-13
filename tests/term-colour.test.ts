import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The glossary's blue is the only signal that a word can be tapped, so it must stay readable on
// every surface marked text can sit on, and stand apart from the body text around it.
const css = readFileSync("src/styles/index.css", "utf8");
const block = (sel: string) => css.slice(css.indexOf(sel), css.indexOf("}", css.indexOf(sel)));
const colour = (b: string, role: string) => b.match(new RegExp(`--color-${role}:\\s*(#[0-9a-f]{6})`, "i"))![1]!;
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe("glossary word colour", () => {
  for (const [theme, sel, againstInk] of [["light", "@theme {", 3], ["dark", ':root[data-theme="dark"] {', 2.85]] as const) {
    it(`${theme}: readable on every text surface and apart from body text`, () => {
      const b = block(sel);
      const term = colour(b, "term");
      for (const s of ["surround", "panel", "inset"]) expect(ratio(term, colour(b, s)), s).toBeGreaterThanOrEqual(4.5);
      expect(ratio(term, colour(b, "ink"))).toBeGreaterThanOrEqual(againstInk);
    });
  }
});

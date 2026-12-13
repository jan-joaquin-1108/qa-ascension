// DEVELOPMENT FIXTURES: invented items used only to test the engine. Not educational content.
import type { AssessmentItem } from "../src/schemas/content.ts";

const base = {
  explanation: "Fixture explanation.",
  learningObjectives: ["FL-1.1.1"],
  kLevel: "K1" as const,
  difficulty: "easy" as const,
  pool: "practice" as const,
  sourceRefs: [{ doc: "ctfl-syllabus", section: "1.1" }],
  verification: { status: "draft" as const, revision: 1 },
};

export const fixtureItems = {
  single: { ...base, id: "fx-single", format: "single-choice", stem: "Pick b.", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }], correct: "b", distractorExplanations: { a: "Not a.", c: "Not c." } },
  multi: { ...base, id: "fx-multi", format: "multiple-select", stem: "Pick a and c.", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }, { id: "d", text: "D" }], correct: ["a", "c"], distractorExplanations: { b: "Not b.", d: "Not d." } },
  tf: { ...base, id: "fx-tf", format: "true-false", stem: "False?", correct: false },
  match: { ...base, id: "fx-match", format: "matching", stem: "Match.", prompts: [{ id: "p1", text: "One" }, { id: "p2", text: "Two" }], choices: [{ id: "x", text: "X" }, { id: "y", text: "Y" }], correct: { p1: "x", p2: "y" } },
  order: { ...base, id: "fx-order", format: "ordering", stem: "Order.", items: [{ id: "a", text: "First" }, { id: "b", text: "Second" }, { id: "c", text: "Third" }], correct: ["a", "b", "c"] },
  numeric: { ...base, id: "fx-num", format: "numeric", stem: "2 + 2?", correct: 4, tolerance: 0.5 },
} satisfies Record<string, AssessmentItem>;

/** Deterministic pseudo-random source (mulberry32). */
export function seeded(seed = 42) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

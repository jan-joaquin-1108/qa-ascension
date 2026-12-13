import { describe, expect, it } from "vitest";
import { evaluate, isAnswerComplete, scrambledOrder, shuffle } from "../src/learning/evaluate.ts";
import { fixtureItems as fx, seeded } from "./fixtures.ts";

describe("evaluate", () => {
  it("single-choice: right and wrong choices", () => {
    expect(evaluate(fx.single, { format: "single-choice", choice: "b" })).toEqual({ correct: true, wrong: [] });
    expect(evaluate(fx.single, { format: "single-choice", choice: "a" })).toEqual({ correct: false, wrong: ["a"] });
  });

  it("multiple-select is all-or-nothing and reports wrong picks and misses", () => {
    expect(evaluate(fx.multi, { format: "multiple-select", choices: ["c", "a"] }).correct).toBe(true);
    const partial = evaluate(fx.multi, { format: "multiple-select", choices: ["a", "b"] });
    expect(partial.correct).toBe(false);
    expect(partial.wrong.sort()).toEqual(["b", "c"]);
  });

  it("true-false", () => {
    expect(evaluate(fx.tf, { format: "true-false", value: false }).correct).toBe(true);
    expect(evaluate(fx.tf, { format: "true-false", value: true }).correct).toBe(false);
  });

  it("matching marks each wrong prompt", () => {
    expect(evaluate(fx.match, { format: "matching", pairs: { p1: "x", p2: "y" } }).correct).toBe(true);
    expect(evaluate(fx.match, { format: "matching", pairs: { p1: "y", p2: "y" } })).toEqual({ correct: false, wrong: ["p1"] });
  });

  it("ordering marks misplaced items", () => {
    expect(evaluate(fx.order, { format: "ordering", order: ["a", "b", "c"] }).correct).toBe(true);
    expect(evaluate(fx.order, { format: "ordering", order: ["b", "a", "c"] })).toEqual({ correct: false, wrong: ["a", "b"] });
  });

  it("numeric respects tolerance", () => {
    expect(evaluate(fx.numeric, { format: "numeric", value: 4.5 }).correct).toBe(true);
    expect(evaluate(fx.numeric, { format: "numeric", value: 4.51 }).correct).toBe(false);
    expect(evaluate(fx.numeric, { format: "numeric", value: null }).correct).toBe(false);
  });

  it("rejects a response of the wrong format", () => {
    expect(() => evaluate(fx.single, { format: "true-false", value: true })).toThrow(/does not match/);
  });
});

describe("isAnswerComplete", () => {
  it("requires exactly the number of answers the stem asks for in multiple-select", () => {
    expect(isAnswerComplete(fx.multi, { format: "multiple-select", choices: ["a"] })).toBe(false);
    expect(isAnswerComplete(fx.multi, { format: "multiple-select", choices: ["a", "b"] })).toBe(true);
  });
  it("requires every matching prompt", () => {
    expect(isAnswerComplete(fx.match, { format: "matching", pairs: { p1: "x" } })).toBe(false);
    expect(isAnswerComplete(fx.match, { format: "matching", pairs: { p1: "x", p2: "x" } })).toBe(true);
  });
  it("requires a choice / value", () => {
    expect(isAnswerComplete(fx.single, { format: "single-choice", choice: null })).toBe(false);
    expect(isAnswerComplete(fx.tf, { format: "true-false", value: null })).toBe(false);
    expect(isAnswerComplete(fx.numeric, { format: "numeric", value: Number.NaN })).toBe(false);
  });
});

describe("shuffling", () => {
  it("shuffle is a permutation and deterministic for a seed", () => {
    const xs = ["a", "b", "c", "d", "e"];
    const s1 = shuffle(xs, seeded(1));
    expect([...s1].sort()).toEqual(xs);
    expect(shuffle(xs, seeded(1))).toEqual(s1);
  });
  it("scrambledOrder never returns the answer key", () => {
    for (let seed = 0; seed < 200; seed++) expect(scrambledOrder(["a", "b"], seeded(seed))).toEqual(["b", "a"]);
    for (let seed = 0; seed < 200; seed++) expect(scrambledOrder(["a", "b", "c"], seeded(seed))).not.toEqual(["a", "b", "c"]);
  });
});

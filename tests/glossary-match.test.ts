import { describe, expect, it } from "vitest";
import { findTerms, makeLookup, makeMatcher, type TermName } from "../src/app/glossary-match.ts";

const names: TermName[] = [
  { id: "testing", name: "testing" },
  { id: "test-object", name: "test object" },
  { id: "test-objective", name: "test objective" },
  { id: "root-cause", name: "root cause" },
  { id: "rca", name: "root cause analysis" },
  { id: "failure", name: "failure" },
  { id: "test-process", name: "test process" },
  { id: "qa", name: "quality assurance" },
  { id: "qa", name: "QA" },
  { id: "risk-based-testing", name: "risk-based testing" },
  { id: "whole-team", name: "whole team approach" },
];
const matcher = makeMatcher(names)!;
const lookup = makeLookup(names);
const ids = (text: string, seen = new Set<string>(), skip?: string) => findTerms(text, matcher, lookup, seen, skip).map((m) => m.id);

describe("glossary matching", () => {
  it("never marks the app's own name, but still marks the term elsewhere, at the right place", () => {
    expect(ids("QA Ascension")).toEqual([]);
    const text = "QA Ascension helps with QA.";
    const [m] = findTerms(text, matcher, lookup, new Set());
    expect(text.slice(m!.start, m!.end)).toBe("QA");
    expect(m!.start).toBe(24);
  });

  it("prefers the longer term at the same place", () => {
    expect(ids("A test objective is not a test object.")).toEqual(["test-objective", "test-object"]);
    expect(ids("Root cause analysis finds the root cause.")).toEqual(["rca", "root-cause"]);
    expect(ids("Risk-based testing is still testing.")).toEqual(["risk-based-testing", "testing"]);
  });

  it("matches plurals, any case, and spaces written as hyphens or line breaks", () => {
    expect(ids("Failures and TEST PROCESSES")).toEqual(["failure", "test-process"]);
    expect(ids("the whole-team approach")).toEqual(["whole-team"]);
    expect(ids("a test\nobject")).toEqual(["test-object"]);
  });

  it("only matches whole words", () => {
    expect(ids("pretesting and testingly and failured")).toEqual([]);
  });

  it("marks each term once, keeps track across calls, and resolves aliases", () => {
    const seen = new Set<string>();
    expect(ids("QA and quality assurance", seen)).toEqual(["qa"]);
    expect(ids("testing, testing, QA", seen)).toEqual(["testing"]);
  });

  it("returns where each match is, and can skip one term", () => {
    const [m] = findTerms("Find the failure.", matcher, lookup, new Set());
    expect("Find the failure.".slice(m!.start, m!.end)).toBe("failure");
    expect(ids("testing a test object", new Set(), "testing")).toEqual(["test-object"]);
  });

  it("has nothing to match with no names", () => {
    expect(makeMatcher([])).toBeNull();
  });
});

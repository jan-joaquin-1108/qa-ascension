// Content integrity: the real CTFL package must pass, and each deliberately broken copy must fail
// with a specific error. These tests check structure and traceability, not accuracy.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { coverageMatrix, validatePackage, type RawPackage, type ReferenceIndex } from "../src/content/validate.ts";

const DIR = path.resolve(__dirname, "../content/ctfl/v4.0.1");
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const loadRaw = (): RawPackage => ({
  syllabus: read(path.join(DIR, "syllabus.json")),
  lessons: Object.fromEntries(readdirSync(path.join(DIR, "lessons")).map((f) => [f, read(path.join(DIR, "lessons", f))])),
  itemFiles: Object.fromEntries(readdirSync(path.join(DIR, "questions")).map((f) => [f, read(path.join(DIR, "questions", f))])),
  glossary: read(path.join(DIR, "glossary.json")),
});
const manifest = read(path.resolve(__dirname, "../references/istqb/manifest.json")) as { documents: { key: string; sha256: string }[] };
const refs: ReferenceIndex = {
  docKeys: new Set(manifest.documents.map((d) => d.key)),
  sha256: Object.fromEntries(manifest.documents.map((d) => [d.key, d.sha256])),
};

type Json = Record<string, any>;
function mutate(fn: (raw: { syllabus: Json; lesson: Json; items: Json[] }) => void) {
  const raw = structuredClone(loadRaw()) as { syllabus: Json; lessons: Record<string, Json>; itemFiles: Record<string, Json> };
  const lesson = Object.values(raw.lessons)[0]!;
  const items = Object.values(raw.itemFiles)[0]!.items as Json[];
  fn({ syllabus: raw.syllabus, lesson, items });
  return validatePackage(raw, refs);
}
const item = (items: Json[], id: string) => items.find((i) => i.id === id)!;

describe("CTFL v4.0.1 package", () => {
  it("passes validation against the reference manifest", () => {
    const r = validatePackage(loadRaw(), refs);
    expect(r.errors).toEqual([]);
    expect(r.pkg).not.toBeNull();
  });

  it("has the syllabus's 64 learning objectives with K-levels", () => {
    const syl = read(path.join(DIR, "syllabus.json"));
    expect(syl.learningObjectives).toHaveLength(64);
    const counts = syl.learningObjectives.reduce((m: Json, lo: Json) => ({ ...m, [lo.kLevel]: (m[lo.kLevel] ?? 0) + 1 }), {});
    expect(counts).toEqual({ K1: 14, K2: 42, K3: 8 });
  });

  it("committed coverage.json matches the generated matrix", () => {
    const r = validatePackage(loadRaw(), refs);
    expect(read(path.join(DIR, "coverage.json"))).toEqual(JSON.parse(JSON.stringify(coverageMatrix(r.pkg!))));
  });

  it("never reports the syllabus complete while objectives lack reviewed content", () => {
    const m = coverageMatrix(validatePackage(loadRaw(), refs).pkg!);
    expect(m.summary.syllabusComplete).toBe(false);
    expect(m.summary.missing).toBeGreaterThan(0);
    // §1.1 was human-reviewed by the owner on 2026-12-13.
    expect(m.objectives.find((o) => o.id === "FL-1.1.1")!.status).toBe("complete");
    expect(m.objectives.find((o) => o.id === "FL-1.1.2")!.status).toBe("complete");
  });

  it("counts an objective unverified while any of its content is not human-reviewed", () => {
    const unreviewedItem = mutate(({ items }) => (item(items, "ctfl-1.1-q01").verification.status = "source-checked"));
    expect(coverageMatrix(unreviewedItem.pkg!).objectives.find((o) => o.id === "FL-1.1.1")!.status).toBe("unverified");
    const unreviewedLesson = mutate(({ lesson }) => (lesson.verification.status = "draft"));
    const m = coverageMatrix(unreviewedLesson.pkg!);
    expect(m.objectives.find((o) => o.id === "FL-1.1.1")!.status).toBe("unverified");
    expect(m.objectives.find((o) => o.id === "FL-1.1.2")!.status).toBe("unverified");
  });
});

describe("validation catches broken content", () => {
  const cases: [string, Parameters<typeof mutate>[0], RegExp][] = [
    ["duplicate item ids", ({ items }) => (items[1]!.id = items[0]!.id), /duplicate assessment item id/],
    ["answer key not an option", ({ items }) => (item(items, "ctfl-1.1-q01").correct = "z"), /answer key "z" is not an option/],
    ["missing distractor explanation", ({ items }) => delete item(items, "ctfl-1.1-q01").distractorExplanations.b, /missing explanation for wrong option "b"/],
    ["missing explanation", ({ items }) => (item(items, "ctfl-1.1-q03").explanation = ""), /explanation/],
    ["unknown learning objective", ({ items }) => (item(items, "ctfl-1.1-q03").learningObjectives = ["FL-9.9.9"]), /unknown learning objective FL-9.9.9/],
    ["item K-level above objective", ({ items }) => (item(items, "ctfl-1.1-q03").kLevel = "K3"), /K-level K3 is above/],
    ["unsupported format", ({ items }) => (item(items, "ctfl-1.1-q03").format = "essay"), /format/],
    ["missing source refs", ({ items }) => (item(items, "ctfl-1.1-q03").sourceRefs = []), /sourceRefs/],
    ["unknown source document", ({ items }) => (item(items, "ctfl-1.1-q03").sourceRefs = [{ doc: "made-up", section: "1" }]), /unknown source document "made-up"/],
    ["ordering key not a permutation", ({ items }) => (item(items, "ctfl-1.1-q05").correct = ["reproduce", "reproduce", "fix", "confirm"]), /permutation/],
    ["matching key incomplete", ({ items }) => delete item(items, "ctfl-1.1-q07").correct.p4, /every prompt/],
    ["challenge references a missing item", ({ lesson }) => lesson.challenge.push("ctfl-1.1-q99"), /unknown item ctfl-1.1-q99/],
    ["invalid exam config", ({ syllabus }) => (syllabus.exam.passScore = 41), /pass score 41 exceeds/],
    ["exam distribution not summing to question count", ({ syllabus }) => (syllabus.exam.objectiveDistribution = { "FL-1.1.1": 3 }), /distribution sums to 3/],
    ["syllabus built from a different file", ({ syllabus }) => (syllabus.source.sha256 = "0".repeat(64)), /sha256 differs/],
    ["concept unit without a source", ({ lesson }) => (lesson.units[0].sourceRefs = []), /needs a source reference/],
  ];
  it.each(cases)("%s", (_name, fn, pattern) => {
    const r = mutate(fn);
    expect(r.pkg).toBeNull();
    expect(r.errors.join("\n")).toMatch(pattern);
  });
});

describe("quest order", () => {
  it("leads through chapter 1 in syllabus order, including split sections, and ends", async () => {
    const { nextLesson } = await import("../src/content/load.ts");
    const chain: string[] = [];
    for (let id: string | undefined = "ctfl-1.1-what-is-testing"; id; id = nextLesson(id)?.id) chain.push(id);
    expect(chain).toEqual([
      "ctfl-1.1-what-is-testing",
      "ctfl-1.2-why-testing-is-necessary",
      "ctfl-1.3-testing-principles",
      "ctfl-1.4a-test-activities",
      "ctfl-1.4b-testware-traceability-roles",
      "ctfl-1.5-essential-skills",
    ]);
    expect(nextLesson("no-such-lesson")).toBeNull();
  });

  it("gives every chapter 1 objective at least 3 practice items, one at its own K-level", async () => {
    const m = coverageMatrix(validatePackage(loadRaw(), refs).pkg!);
    const ch1 = m.objectives.filter((o) => o.id.startsWith("FL-1."));
    expect(ch1).toHaveLength(14);
    for (const o of ch1) expect(["complete", "unverified"], `${o.id} is ${o.status}`).toContain(o.status);
  });
});

describe("glossary checks", () => {
  type Raw = { lessons: Record<string, Json>; glossary: { terms: Json[] } };
  const raw = () => structuredClone(loadRaw()) as unknown as Raw;

  it("needs an entry for every term a lesson lists", () => {
    const r = raw();
    const name = Object.values(r.lessons)[0]!.glossaryTerms[0] as string;
    r.glossary.terms = r.glossary.terms.filter((t) => t.term !== name);
    expect(validatePackage(r as never, refs).errors).toContain(
      `lesson ${Object.values(r.lessons)[0]!.id}: glossary term "${name}" has no entry in glossary.json`,
    );
  });

  it("rejects two terms answering to the same name", () => {
    const r = raw();
    const [a, b] = r.glossary.terms;
    b!.aliases = [...b!.aliases, a!.term.toUpperCase()];
    expect(validatePackage(r as never, refs).errors).toContain(`glossary: "${a!.term.toUpperCase()}" is used by both ${a!.id} and ${b!.id}`);
  });

  it("gives every term a source and a plain explanation; other parts only where they say something", () => {
    for (const t of raw().glossary.terms) {
      expect(t.sourceRefs.length, t.id).toBeGreaterThan(0);
      expect(t.simple, `${t.id}.simple`).toBeTruthy();
      expect(t, `${t.id} has no example`).not.to.have.property("example");
      for (const k of ["purpose", "whenWhere", "how", "why"]) if (k in t) expect(t[k], `${t.id}.${k}`).toBeTruthy();
    }
  });

  it("rejects a retired or unknown field on a term", () => {
    const r = raw();
    r.glossary.terms[0]!.example = "An invented scene.";
    expect(validatePackage(r as never, refs).errors.join("\n")).toMatch(/example/);
  });
});

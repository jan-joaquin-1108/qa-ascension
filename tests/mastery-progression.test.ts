import { describe, expect, it } from "vitest";
import { itemXp, lessonXp, levelFromXp, newAchievements, xpForLevel, XP_RULES } from "../src/game/progression.ts";
import { objectiveMastery, type Attempt } from "../src/learning/mastery.ts";
import * as session from "../src/learning/session.ts";

const LO = { id: "FL-1.1.2", kLevel: "K2" as const };
const at = (day: number) => new Date(Date.UTC(2026, 0, 1 + day, 12)).toISOString();
const attempt = (itemId: string, correct: boolean, day = 0, extra: Partial<Attempt> = {}): Attempt => ({
  itemId,
  objectives: [LO.id],
  kLevel: "K2",
  correct,
  firstTry: true,
  hintUsed: false,
  activity: "lesson",
  at: at(day),
  ...extra,
});

describe("objectiveMastery", () => {
  it("is not-started without evidence", () => {
    expect(objectiveMastery(LO, []).level).toBe("not-started");
    expect(objectiveMastery(LO, [{ ...attempt("q1", true), objectives: ["FL-9.9.9"] }]).level).toBe("not-started");
  });

  it("needs several distinct questions: repeating one easy question does not inflate mastery", () => {
    const grind = Array.from({ length: 20 }, (_, i) => attempt("q1", true, 0, { at: `2026-01-01T12:00:${String(i).padStart(2, "0")}Z` }));
    const m = objectiveMastery(LO, grind);
    expect(m.distinctItems).toBe(1);
    expect(m.level).toBe("learning");
  });

  it("becomes proficient with >= 3 distinct items at >= 80% including one at the objective's K-level", () => {
    const m = objectiveMastery(LO, [attempt("q1", true), attempt("q2", true), attempt("q3", true)]);
    expect(m).toMatchObject({ level: "proficient", score: 1, distinctItems: 3, delayedRecall: false });
  });

  it("does not reach proficient when only lower K-level items were answered", () => {
    const k1 = (id: string) => attempt(id, true, 0, { kLevel: "K1" });
    expect(objectiveMastery(LO, [k1("q1"), k1("q2"), k1("q3")]).level).toBe("learning");
  });

  it("ignores retries and hint-assisted answers as evidence of knowing", () => {
    const attempts = [
      attempt("q1", false),
      attempt("q1", true, 0, { firstTry: false }),
      attempt("q2", true, 0, { hintUsed: true }),
      attempt("q3", true),
    ];
    const m = objectiveMastery(LO, attempts);
    expect(m.score).toBeCloseTo(1 / 3);
    expect(m.level).toBe("learning");
  });

  it("uses the latest first try per item, so later success replaces an early miss", () => {
    const m = objectiveMastery(LO, [attempt("q1", false, 0), attempt("q2", true, 0), attempt("q3", true, 0), attempt("q1", true, 1)]);
    expect(m.score).toBe(1);
  });

  it("is mastered only after delayed recall (>= 3 days after first exposure)", () => {
    const base = [attempt("q1", true, 0), attempt("q2", true, 0), attempt("q3", true, 0)];
    expect(objectiveMastery(LO, [...base, attempt("q4", true, 2)]).level).toBe("proficient");
    const m = objectiveMastery(LO, [...base, attempt("q4", true, 3)]);
    expect(m.delayedRecall).toBe(true);
    expect(m.level).toBe("mastered");
  });
});

describe("experience and levels", () => {
  it("level thresholds grow: 0, 100, 300, 600", () => {
    expect([1, 2, 3, 4].map(xpForLevel)).toEqual([0, 100, 300, 600]);
    expect(levelFromXp(0)).toMatchObject({ level: 1, toNext: 100 });
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100)).toMatchObject({ level: 2, intoLevel: 0, levelSpan: 200 });
    expect(levelFromXp(650).level).toBe(4);
  });

  it("awards full XP only the first time an item is answered correctly", () => {
    expect(itemXp({ correct: true, firstTry: true, everCorrectBefore: false })).toBe(XP_RULES.itemFirstCorrectFirstTry);
    expect(itemXp({ correct: true, firstTry: false, everCorrectBefore: false })).toBe(XP_RULES.itemFirstCorrectAfterRetry);
    expect(itemXp({ correct: true, firstTry: true, everCorrectBefore: true })).toBe(XP_RULES.itemRepeatCorrect);
    expect(itemXp({ correct: false, firstTry: true, everCorrectBefore: false })).toBe(0);
    expect(lessonXp(true)).toBeGreaterThan(lessonXp(false));
  });

  it("grants achievements once", () => {
    const first = newAchievements({ lessonId: "l", firstTryCorrect: 3, total: 8 }, new Set(), 1);
    expect(first.map((a) => a.id)).toEqual(["first-quest"]);
    expect(newAchievements({ lessonId: "l", firstTryCorrect: 3, total: 8 }, new Set(["first-quest"]), 1)).toEqual([]);
    const flawless = newAchievements({ lessonId: "l", firstTryCorrect: 8, total: 8 }, new Set(["first-quest"]), 1);
    expect(flawless.map((a) => a.id)).toEqual(["flawless-quest"]);
  });
});

describe("quest session", () => {
  it("re-queues an item missed on its first try once, then finishes", () => {
    let s = session.startSession(["a", "b"]);
    s = session.answer(s, "a", false);
    expect(s.queue).toEqual(["a", "b", "a"]);
    s = session.advance(s);
    s = session.answer(s, "b", true);
    s = session.advance(s);
    expect(session.currentItem(s)).toBe("a");
    expect(session.isFirstTry(s, "a")).toBe(false);
    s = session.answer(s, "a", false); // missed again: not re-queued a second time
    expect(s.queue).toHaveLength(3);
    s = session.advance(s);
    expect(session.isDone(s)).toBe(true);
    expect(session.firstTryCorrect(s)).toBe(1);
  });

  it("rejects answering an item that is not current", () => {
    expect(() => session.answer(session.startSession(["a", "b"]), "b", true)).toThrow();
  });
});

// Learning-objective mastery from assessment evidence. Deliberately simple and explainable;
// documented in docs/product/learning-and-progression.md. Not a prediction of exam results.
import type { KLevel, LearningObjective } from "../schemas/content.ts";

export interface Attempt {
  id?: number;
  itemId: string;
  objectives: string[];
  kLevel: KLevel;
  correct: boolean;
  /** First answer to this item within the current activity (lesson challenge, review...). */
  firstTry: boolean;
  hintUsed: boolean;
  activity: "lesson" | "review" | "diagnostic" | "exam";
  at: string; // ISO timestamp
}

export type MasteryLevel = "not-started" | "learning" | "proficient" | "mastered";

export interface ObjectiveMastery {
  objective: string;
  level: MasteryLevel;
  /** Share of distinct items answered correctly on their latest first try (0..1). */
  score: number;
  distinctItems: number;
  delayedRecall: boolean;
}

export const MASTERY_RULES = {
  /** Only the most recent N distinct items count, so old evidence fades out. */
  recentItems: 10,
  proficientScore: 0.8,
  proficientMinItems: 3,
  /** A correct first try at least this long after the first exposure counts as delayed recall. */
  delayedRecallDays: 3,
} as const;

const K = { K1: 1, K2: 2, K3: 3, K4: 4 } as const;
const DAY_MS = 86_400_000;

/**
 * Evidence = each distinct item's most recent first-try attempt. Retries after seeing feedback
 * and hint-assisted answers do not count as correct, and repeating one item adds no extra weight.
 */
export function objectiveMastery(lo: Pick<LearningObjective, "id" | "kLevel">, attempts: readonly Attempt[]): ObjectiveMastery {
  const relevant = attempts.filter((a) => a.objectives.includes(lo.id)).sort((a, b) => a.at.localeCompare(b.at));
  if (!relevant.length) return { objective: lo.id, level: "not-started", score: 0, distinctItems: 0, delayedRecall: false };

  const latestFirstTry = new Map<string, Attempt>();
  for (const a of relevant) if (a.firstTry) latestFirstTry.set(a.itemId, a);
  const evidence = [...latestFirstTry.values()]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, MASTERY_RULES.recentItems);

  const counts = (a: Attempt) => a.correct && !a.hintUsed;
  const correct = evidence.filter(counts);
  const score = evidence.length ? correct.length / evidence.length : 0;
  const atLevel = correct.some((a) => K[a.kLevel] >= K[lo.kLevel]);

  const firstExposure = Date.parse(relevant[0]!.at);
  const delayedRecall = relevant.some(
    (a) => a.firstTry && counts(a) && Date.parse(a.at) - firstExposure >= MASTERY_RULES.delayedRecallDays * DAY_MS,
  );

  let level: MasteryLevel = "learning";
  if (evidence.length >= MASTERY_RULES.proficientMinItems && score >= MASTERY_RULES.proficientScore && atLevel)
    level = delayedRecall ? "mastered" : "proficient";

  return { objective: lo.id, level, score, distinctItems: evidence.length, delayedRecall };
}

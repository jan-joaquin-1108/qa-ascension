// Answer evaluation for every assessment format. Pure functions, no UI.
import type { AssessmentItem } from "../schemas/content.ts";

export type Response =
  | { format: "single-choice"; choice: string | null }
  | { format: "multiple-select"; choices: string[] }
  | { format: "true-false"; value: boolean | null }
  | { format: "matching"; pairs: Record<string, string> }
  | { format: "ordering"; order: string[] }
  | { format: "numeric"; value: number | null };

export interface Evaluation {
  correct: boolean;
  /** Ids of the options/prompts/positions the learner got wrong, for targeted feedback. */
  wrong: string[];
}

/** True when the learner has given a complete answer that can be submitted. */
export function isAnswerComplete(item: AssessmentItem, r: Response): boolean {
  switch (item.format) {
    case "single-choice":
      return r.format === "single-choice" && r.choice != null;
    case "multiple-select":
      // The stem states how many to pick; require exactly that many.
      return r.format === "multiple-select" && r.choices.length === item.correct.length;
    case "true-false":
      return r.format === "true-false" && r.value != null;
    case "matching":
      return r.format === "matching" && item.prompts.every((p) => r.pairs[p.id]);
    case "ordering":
      return r.format === "ordering" && r.order.length === item.items.length;
    case "numeric":
      return r.format === "numeric" && r.value != null && Number.isFinite(r.value);
  }
}

/** All-or-nothing scoring, as in ISTQB exams: partial answers score as incorrect. */
export function evaluate(item: AssessmentItem, r: Response): Evaluation {
  if (r.format !== item.format) throw new Error(`response format ${r.format} does not match item ${item.id} (${item.format})`);
  switch (item.format) {
    case "single-choice": {
      const choice = (r as Extract<Response, { format: "single-choice" }>).choice;
      const ok = choice === item.correct;
      return { correct: ok, wrong: ok || choice == null ? [] : [choice] };
    }
    case "multiple-select": {
      const choices = (r as Extract<Response, { format: "multiple-select" }>).choices;
      const wrongPicked = choices.filter((c) => !item.correct.includes(c));
      const missed = item.correct.filter((c) => !choices.includes(c));
      return { correct: wrongPicked.length === 0 && missed.length === 0, wrong: [...wrongPicked, ...missed] };
    }
    case "true-false": {
      const value = (r as Extract<Response, { format: "true-false" }>).value;
      return { correct: value === item.correct, wrong: value === item.correct ? [] : [String(value)] };
    }
    case "matching": {
      const pairs = (r as Extract<Response, { format: "matching" }>).pairs;
      const wrong = item.prompts.map((p) => p.id).filter((id) => pairs[id] !== item.correct[id]);
      return { correct: wrong.length === 0, wrong };
    }
    case "ordering": {
      const order = (r as Extract<Response, { format: "ordering" }>).order;
      const wrong = item.correct.filter((id, i) => order[i] !== id);
      return { correct: wrong.length === 0 && order.length === item.correct.length, wrong };
    }
    case "numeric": {
      const value = (r as Extract<Response, { format: "numeric" }>).value;
      const ok = value != null && Math.abs(value - item.correct) <= item.tolerance + 1e-9;
      return { correct: ok, wrong: ok ? [] : ["value"] };
    }
  }
}

/** Fisher-Yates with an injectable random source, so tests can be deterministic. */
export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** A shuffled order guaranteed to differ from the answer key (when more than one item). */
export function scrambledOrder(ids: readonly string[], random: () => number = Math.random): string[] {
  if (ids.length < 2) return [...ids];
  for (let tries = 0; tries < 20; tries++) {
    const s = shuffle(ids, random);
    if (s.some((id, i) => id !== ids[i])) return s;
  }
  return [...ids.slice(1), ids[0]!];
}

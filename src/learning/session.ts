// Quest challenge session: items are asked in order; an item missed on its first try comes back
// once at the end of the quest, so the learner can apply the explanation. Pure state transitions.

export interface QuestSession {
  queue: string[];
  position: number;
  firstTry: Record<string, boolean>; // item id -> correct on first try
  requeued: string[];
  total: number;
}

export function startSession(itemIds: readonly string[]): QuestSession {
  return { queue: [...itemIds], position: 0, firstTry: {}, requeued: [], total: itemIds.length };
}

export const currentItem = (s: QuestSession) => s.queue[s.position] ?? null;
export const isFirstTry = (s: QuestSession, itemId: string) => !(itemId in s.firstTry);
export const isDone = (s: QuestSession) => s.position >= s.queue.length;
export const firstTryCorrect = (s: QuestSession) => Object.values(s.firstTry).filter(Boolean).length;

export function answer(s: QuestSession, itemId: string, correct: boolean): QuestSession {
  if (currentItem(s) !== itemId) throw new Error(`answered ${itemId} but current item is ${currentItem(s)}`);
  const first = isFirstTry(s, itemId);
  const next: QuestSession = { ...s, firstTry: first ? { ...s.firstTry, [itemId]: correct } : s.firstTry };
  if (first && !correct && !s.requeued.includes(itemId)) {
    next.queue = [...s.queue, itemId];
    next.requeued = [...s.requeued, itemId];
  }
  return next;
}

export const advance = (s: QuestSession): QuestSession => ({ ...s, position: s.position + 1 });

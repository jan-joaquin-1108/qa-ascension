// Game progression: experience, levels, achievements and cosmetic rewards.
// Independent of mastery on purpose: XP measures engagement, never knowledge.

export const XP_RULES = {
  lessonFirstCompletion: 50,
  lessonReplay: 10,
  itemFirstCorrectFirstTry: 10,
  itemFirstCorrectAfterRetry: 5,
  itemRepeatCorrect: 1,
  itemIncorrect: 0,
} as const;

/** Total XP needed to reach a level: 0, 100, 300, 600, 1000, ... */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

export function levelFromXp(xp: number) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, intoLevel: xp - floor, levelSpan: next - floor, toNext: next - xp };
}

export function itemXp(opts: { correct: boolean; firstTry: boolean; everCorrectBefore: boolean }) {
  if (!opts.correct) return XP_RULES.itemIncorrect;
  if (opts.everCorrectBefore) return XP_RULES.itemRepeatCorrect;
  return opts.firstTry ? XP_RULES.itemFirstCorrectFirstTry : XP_RULES.itemFirstCorrectAfterRetry;
}

export const lessonXp = (firstCompletion: boolean) =>
  firstCompletion ? XP_RULES.lessonFirstCompletion : XP_RULES.lessonReplay;

// ---- Rewards ---------------------------------------------------------------------------------

export interface Cosmetic {
  id: string;
  name: string;
  description: string;
}

export const CRESTS: Cosmetic[] = [
  { id: "crest-shield", name: "Shield", description: "Steady and dependable." },
  { id: "crest-sword", name: "Sword", description: "Cuts to the root cause." },
  { id: "crest-bow", name: "Bow", description: "Precise from afar." },
  { id: "crest-tower", name: "Tower", description: "Watchful over the realm." },
];

export const AVATARS: { id: import("../schemas/save.ts").AvatarId; name: string }[] = [
  { id: "femaleAdventurer", name: "Adventurer" },
  { id: "maleAdventurer", name: "Adventurer" },
  { id: "femalePerson", name: "Townsfolk" },
  { id: "malePerson", name: "Townsfolk" },
];

export const UNLOCKABLE_COSMETICS: Cosmetic[] = [
  { id: "lantern-of-purpose", name: "Lantern of Purpose", description: "Lit by finishing your first quest." },
  { id: "clear-sight-circlet", name: "Circlet of Clear Sight", description: "Worn by those who answer true on the first try." },
];

export const DEFAULT_TITLE = "Novice Tester";

export interface Achievement {
  id: string;
  name: string;
  description: string;
  rewardTitle?: string;
  rewardCosmetic?: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first-quest",
    name: "The Journey Begins",
    description: "Complete your first quest.",
    rewardTitle: "Seeker of Purpose",
    rewardCosmetic: "lantern-of-purpose",
  },
  {
    id: "flawless-quest",
    name: "Clear Sight",
    description: "Answer every challenge in a quest correctly on the first try.",
    rewardTitle: "Clear-Eyed Tester",
    rewardCosmetic: "clear-sight-circlet",
  },
];

export interface QuestOutcome {
  lessonId: string;
  firstTryCorrect: number;
  total: number;
}

/** Achievements newly earned by a completed quest, given those already held. */
export function newAchievements(outcome: QuestOutcome, held: ReadonlySet<string>, completedQuests: number): Achievement[] {
  const earned: Achievement[] = [];
  const add = (id: string) => {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (a && !held.has(id)) earned.push(a);
  };
  if (completedQuests >= 1) add("first-quest");
  if (outcome.total > 0 && outcome.firstTryCorrect === outcome.total) add("flawless-quest");
  return earned;
}

// Game state for the UI. Every change is written to IndexedDB immediately (auto-save);
// React state mirrors what is stored. Plain React context: no state library needed yet.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ACHIEVEMENTS,
  itemXp,
  lessonXp,
  levelFromXp,
  newAchievements,
  type Achievement,
  type QuestOutcome,
} from "../game/progression.ts";
import type { Attempt } from "../learning/mastery.ts";
import type { AssessmentItem } from "../schemas/content.ts";
import type { ContentFlag, Player, SaveFile, Settings, AvatarId } from "../schemas/save.ts";
import { db as defaultDb, type AscensionDb, type AttemptRow, type FlagRow } from "../persistence/db.ts";
import * as store from "../persistence/save.ts";

export interface QuestResult {
  xpGained: number;
  levelBefore: number;
  levelAfter: number;
  achievements: Achievement[];
  firstCompletion: boolean;
}

interface GameState {
  ready: boolean;
  loadError: string | null;
  player: Player | null;
  attempts: AttemptRow[];
  flags: FlagRow[];
}

export interface GameApi extends GameState {
  createPlayer(name: string, crest: string, avatar: AvatarId): Promise<void>;
  recordAnswer(item: AssessmentItem, correct: boolean, firstTry: boolean): Promise<number>;
  completeQuest(outcome: QuestOutcome): Promise<QuestResult>;
  updatePlayer(patch: Partial<Pick<Player, "title" | "equippedCosmetic" | "crest" | "avatar" | "name">>): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  flagContent(flag: Omit<ContentFlag, "id" | "at" | "resolved">): Promise<void>;
  exportSave(): Promise<SaveFile>;
  importSave(save: SaveFile): Promise<void>;
  resetProgress(): Promise<void>;
}

const GameContext = createContext<GameApi | null>(null);

export function GameProvider({ children, database = defaultDb }: { children: ReactNode; database?: AscensionDb }) {
  const [state, setState] = useState<GameState>({ ready: false, loadError: null, player: null, attempts: [], flags: [] });
  const ref = useRef(state);
  ref.current = state;
  // Serialize writes so two quick actions cannot interleave and lose an update.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const serial = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(fn, fn);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  const reload = useCallback(async () => {
    const data = await store.loadAll(database);
    setState({ ready: true, loadError: null, ...data });
  }, [database]);

  useEffect(() => {
    reload().catch((err: unknown) =>
      setState((s) => ({ ...s, ready: true, loadError: err instanceof Error ? err.message : String(err) })),
    );
  }, [reload]);

  const writePlayer = useCallback(
    async (player: Player) => {
      await store.savePlayer(database, player);
      setState((s) => ({ ...s, player }));
    },
    [database],
  );

  const requirePlayer = () => {
    const p = ref.current.player;
    if (!p) throw new Error("No player profile yet.");
    return p;
  };

  const api = useMemo<GameApi>(
    () => ({
      ...state,
      createPlayer: (name, crest, avatar) => serial(() => writePlayer(store.newPlayer(name, crest, avatar))),

      recordAnswer: (item, correct, firstTry) =>
        serial(async () => {
          const player = requirePlayer();
          const attempt: Attempt = {
            itemId: item.id,
            objectives: item.learningObjectives,
            kLevel: item.kLevel,
            correct,
            firstTry,
            hintUsed: false,
            activity: "lesson",
            at: new Date().toISOString(),
          };
          const xp = itemXp({ correct, firstTry, everCorrectBefore: player.correctItems.includes(item.id) });
          const next: Player = {
            ...player,
            xp: player.xp + xp,
            correctItems: correct && !player.correctItems.includes(item.id) ? [...player.correctItems, item.id] : player.correctItems,
          };
          await store.addAttempts(database, [attempt]);
          await store.savePlayer(database, next);
          setState((s) => ({ ...s, player: next, attempts: [...s.attempts, attempt] }));
          return xp;
        }),

      completeQuest: (outcome) =>
        serial(async () => {
          const player = requirePlayer();
          const now = new Date().toISOString();
          const prev = player.lessons[outcome.lessonId];
          const firstCompletion = !prev;
          const lessons = {
            ...player.lessons,
            [outcome.lessonId]: {
              timesCompleted: (prev?.timesCompleted ?? 0) + 1,
              firstCompletedAt: prev?.firstCompletedAt ?? now,
              lastCompletedAt: now,
              bestFirstTryCorrect: Math.max(prev?.bestFirstTryCorrect ?? 0, outcome.firstTryCorrect),
              total: outcome.total,
            },
          };
          const earned = newAchievements(outcome, new Set(Object.keys(player.achievements)), Object.keys(lessons).length);
          const questXp = lessonXp(firstCompletion);
          const next: Player = {
            ...player,
            lessons,
            xp: player.xp + questXp,
            achievements: { ...player.achievements, ...Object.fromEntries(earned.map((a) => [a.id, now])) },
            unlockedTitles: unique([...player.unlockedTitles, ...earned.flatMap((a) => (a.rewardTitle ? [a.rewardTitle] : []))]),
            unlockedCosmetics: unique([...player.unlockedCosmetics, ...earned.flatMap((a) => (a.rewardCosmetic ? [a.rewardCosmetic] : []))]),
          };
          await writePlayer(next);
          return {
            xpGained: questXp,
            levelBefore: levelFromXp(player.xp).level,
            levelAfter: levelFromXp(next.xp).level,
            achievements: earned,
            firstCompletion,
          };
        }),

      updatePlayer: (patch) => serial(() => writePlayer({ ...requirePlayer(), ...patch })),
      updateSettings: (patch) =>
        serial(() => {
          const p = requirePlayer();
          return writePlayer({ ...p, settings: { ...p.settings, ...patch } });
        }),

      flagContent: (flag) =>
        serial(async () => {
          const saved = await store.addFlag(database, { ...flag, at: new Date().toISOString(), resolved: false });
          setState((s) => ({ ...s, flags: [...s.flags, saved] }));
        }),

      exportSave: () => store.exportSave(database),
      importSave: (save) =>
        serial(async () => {
          await store.importSave(database, save);
          await reload();
        }),
      resetProgress: () =>
        serial(async () => {
          await store.resetAll(database);
          await reload();
        }),
    }),
    [state, database, serial, writePlayer, reload],
  );

  return <GameContext.Provider value={api}>{children}</GameContext.Provider>;
}

const unique = <T,>(xs: T[]) => [...new Set(xs)];

export function useGame(): GameApi {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside <GameProvider>");
  return ctx;
}

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);

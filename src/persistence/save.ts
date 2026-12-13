// Load/store the player, record attempts, and export/import save files.
import { DEFAULT_TITLE } from "../game/progression.ts";
import { DEFAULT_AVATAR, LEGACY_CRESTS, SAVE_FORMAT, SAVE_VERSION, SaveFile, upgradeAvatar, type Avatar, type Player } from "../schemas/save.ts";
import type { AscensionDb, AttemptRow, FlagRow } from "./db.ts";

export function newPlayer(name: string, crest: string, avatar: Avatar = DEFAULT_AVATAR, now = new Date()): Player {
  return {
    id: "player",
    name: name.trim(),
    crest,
    avatar,
    title: DEFAULT_TITLE,
    equippedCosmetic: null,
    createdAt: now.toISOString(),
    xp: 0,
    achievements: {},
    unlockedTitles: [DEFAULT_TITLE],
    unlockedCosmetics: [],
    lessons: {},
    correctItems: [],
    settings: { reducedMotion: "system" },
  };
}

export async function loadAll(db: AscensionDb) {
  const [player, attempts, flags] = await Promise.all([db.player.get("player"), db.attempts.toArray(), db.flags.toArray()]);
  return { player: player ?? null, attempts, flags };
}

export const savePlayer = (db: AscensionDb, player: Player) => db.player.put(player);

export async function addAttempts(db: AscensionDb, attempts: AttemptRow[]) {
  await db.attempts.bulkAdd(attempts);
}

export async function addFlag(db: AscensionDb, flag: FlagRow) {
  const id = await db.flags.add(flag);
  return { ...flag, id: id as number };
}

export async function exportSave(db: AscensionDb, now = new Date()): Promise<SaveFile> {
  const { player, attempts, flags } = await loadAll(db);
  if (!player) throw new Error("There is no saved game to export yet.");
  return { format: SAVE_FORMAT, saveVersion: SAVE_VERSION, exportedAt: now.toISOString(), player, attempts, flags };
}

export const saveFileName = (save: SaveFile) =>
  `qa-ascension-${save.player.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${save.exportedAt.slice(0, 10)}.json`;

/** Upgrades a save from version n to n + 1. Keep every step: old exports must stay importable. */
const MIGRATIONS: Record<number, (data: Record<string, unknown>) => Record<string, unknown>> = {
  // 1 → 2: renamed crests, new avatar field.
  1: (data) => {
    const player = data.player as Record<string, unknown> | undefined;
    if (!player || typeof player !== "object") return data;
    const crest = typeof player.crest === "string" ? (LEGACY_CRESTS[player.crest] ?? player.crest) : player.crest;
    return { ...data, player: { ...player, crest, avatar: player.avatar ?? "femaleAdventurer" } };
  },
  // 2 → 3: ready-made character id becomes a built avatar.
  2: (data) => {
    const player = data.player as Record<string, unknown> | undefined;
    if (!player || typeof player !== "object") return data;
    return { ...data, player: { ...player, avatar: upgradeAvatar(player.avatar) } };
  },
};

export type ParseResult = { ok: true; save: SaveFile } | { ok: false; error: string };

export function parseSave(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file is not valid JSON." };
  }
  if (typeof data !== "object" || data === null || (data as { format?: unknown }).format !== SAVE_FORMAT)
    return { ok: false, error: "This is not a QA Ascension save file." };
  let obj = data as Record<string, unknown>;
  let version = Number(obj.saveVersion);
  if (!Number.isInteger(version) || version < 1) return { ok: false, error: "The save file has no valid version." };
  if (version > SAVE_VERSION)
    return { ok: false, error: `This save file comes from a newer app version (save format ${version}). Update the app first.` };
  while (version < SAVE_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) return { ok: false, error: `No migration from save format ${version}.` };
    obj = { ...step(obj), saveVersion: ++version };
  }
  const parsed = SaveFile.safeParse(obj);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: `The save file is damaged (${first?.path.join(".") || "root"}: ${first?.message}).` };
  }
  return { ok: true, save: parsed.data };
}

/** Replaces all local progress with the save file's contents, atomically. */
export async function importSave(db: AscensionDb, save: SaveFile) {
  await db.transaction("rw", db.player, db.attempts, db.flags, async () => {
    await Promise.all([db.player.clear(), db.attempts.clear(), db.flags.clear()]);
    await db.player.put(save.player);
    await db.attempts.bulkAdd(save.attempts.map(({ id: _id, ...a }) => a));
    await db.flags.bulkAdd(save.flags.map(({ id: _id, ...f }) => f));
  });
}

export async function resetAll(db: AscensionDb) {
  await db.transaction("rw", db.player, db.attempts, db.flags, async () => {
    await Promise.all([db.player.clear(), db.attempts.clear(), db.flags.clear()]);
  });
}

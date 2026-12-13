// Player data model and the portable save-file format. Bump SAVE_VERSION and add a migration in
// src/persistence/save.ts whenever a persisted shape changes.
import { z } from "zod";
import { KLevel } from "./content.ts";

export const SAVE_VERSION = 3; // 1 → 2: crests renamed, avatar added; 2 → 3: avatar built from shape parts
export const SAVE_FORMAT = "qa-ascension-save";

const IsoDate = z.string().refine((s) => !Number.isNaN(Date.parse(s)), "ISO timestamp");

export const LessonRecord = z.object({
  timesCompleted: z.number().int().nonnegative(),
  firstCompletedAt: IsoDate,
  lastCompletedAt: IsoDate,
  bestFirstTryCorrect: z.number().int().nonnegative(),
  total: z.number().int().positive(),
});
export type LessonRecord = z.infer<typeof LessonRecord>;

export const Settings = z.object({
  reducedMotion: z.enum(["system", "on", "off"]),
});
export type Settings = z.infer<typeof Settings>;

/** Player avatar, built from Kenney "Shape Characters" parts (CC0): body colour and shape, and a face. */
export const AvatarColor = z.enum(["blue", "green", "yellow", "pink", "purple", "red"]);
export const AvatarShape = z.enum(["squircle", "circle", "square", "rhombus"]);
export const AvatarFace = z.enum(["a", "c", "f", "d", "h", "l"]);
export type AvatarColor = z.infer<typeof AvatarColor>;
export type AvatarShape = z.infer<typeof AvatarShape>;
export type AvatarFace = z.infer<typeof AvatarFace>;
export const Avatar = z.object({ color: AvatarColor, shape: AvatarShape, face: AvatarFace });
export type Avatar = z.infer<typeof Avatar>;
export const DEFAULT_AVATAR: Avatar = { color: "blue", shape: "squircle", face: "a" };

/** Save format 2 stored one of four ready-made characters; format 3 maps each to a built avatar. */
export const LEGACY_AVATARS: Record<string, Avatar> = {
  femaleAdventurer: { color: "pink", shape: "squircle", face: "c" },
  maleAdventurer: { color: "green", shape: "square", face: "a" },
  femalePerson: { color: "purple", shape: "circle", face: "l" },
  malePerson: { color: "yellow", shape: "circle", face: "f" },
};
export const upgradeAvatar = (old: unknown): Avatar =>
  typeof old === "string" ? (LEGACY_AVATARS[old] ?? DEFAULT_AVATAR) : Avatar.safeParse(old).success ? (old as Avatar) : DEFAULT_AVATAR;

/** Crests renamed in save format 2 (hand-drawn emblems replaced by Kenney icons). */
export const LEGACY_CRESTS: Record<string, string> = { "crest-owl": "crest-tower", "crest-key": "crest-sword", "crest-compass": "crest-bow" };

export const Player = z.object({
  id: z.literal("player"),
  name: z.string().trim().min(1).max(24),
  crest: z.string(),
  avatar: Avatar,
  title: z.string(),
  equippedCosmetic: z.string().nullable(),
  createdAt: IsoDate,
  xp: z.number().int().nonnegative(),
  achievements: z.record(z.string(), IsoDate), // achievement id -> earned at
  unlockedTitles: z.array(z.string()),
  unlockedCosmetics: z.array(z.string()),
  lessons: z.record(z.string(), LessonRecord),
  correctItems: z.array(z.string()), // items answered correctly at least once (for XP rules)
  settings: Settings,
});
export type Player = z.infer<typeof Player>;

export const AttemptRecord = z.object({
  id: z.number().int().optional(),
  itemId: z.string(),
  objectives: z.array(z.string()),
  kLevel: KLevel,
  correct: z.boolean(),
  firstTry: z.boolean(),
  hintUsed: z.boolean(),
  activity: z.enum(["lesson", "review", "diagnostic", "exam"]),
  at: IsoDate,
});

export const ContentFlag = z.object({
  id: z.number().int().optional(),
  target: z.object({ kind: z.enum(["item", "lesson-unit"]), id: z.string(), revision: z.number().int() }),
  reason: z.enum(["wrong-answer", "unclear", "outdated", "typo", "other"]),
  note: z.string().max(1000),
  at: IsoDate,
  resolved: z.boolean(),
});
export type ContentFlag = z.infer<typeof ContentFlag>;

export const SaveFile = z.object({
  format: z.literal(SAVE_FORMAT),
  saveVersion: z.literal(SAVE_VERSION),
  exportedAt: IsoDate,
  player: Player,
  attempts: z.array(AttemptRecord),
  flags: z.array(ContentFlag),
});
export type SaveFile = z.infer<typeof SaveFile>;

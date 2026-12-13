// IndexedDB storage via Dexie. Schema changes: add a new db.version(n) block with an upgrade
// function; never edit an existing version (players' browsers already hold it).
import Dexie, { type EntityTable } from "dexie";
import type { Attempt } from "../learning/mastery.ts";
import { LEGACY_CRESTS, upgradeAvatar, type ContentFlag, type Player } from "../schemas/save.ts";

export type AttemptRow = Attempt & { id?: number };
export type FlagRow = ContentFlag & { id?: number };

export class AscensionDb extends Dexie {
  player!: EntityTable<Player, "id">;
  attempts!: EntityTable<AttemptRow, "id">;
  flags!: EntityTable<FlagRow, "id">;

  constructor(name = "qa-ascension") {
    super(name);
    this.version(1).stores({
      player: "id",
      attempts: "++id, itemId, at",
      flags: "++id, at",
    });
    // 2: crests renamed and avatar added (same indexes, data upgrade only).
    this.version(2)
      .stores({ player: "id", attempts: "++id, itemId, at", flags: "++id, at" })
      .upgrade((tx) =>
        tx
          .table("player")
          .toCollection()
          .modify((p: Record<string, unknown>) => {
            if (typeof p.crest === "string") p.crest = LEGACY_CRESTS[p.crest] ?? p.crest;
            p.avatar ??= "femaleAdventurer"; // the format-2 default; version 3 converts it
          }),
      );
    // 3: avatar built from shape parts instead of a ready-made character id.
    this.version(3)
      .stores({ player: "id", attempts: "++id, itemId, at", flags: "++id, at" })
      .upgrade((tx) =>
        tx
          .table("player")
          .toCollection()
          .modify((p: Record<string, unknown>) => {
            p.avatar = upgradeAvatar(p.avatar);
          }),
      );
  }
}

export const db = new AscensionDb();

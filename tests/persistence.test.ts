import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Dexie from "dexie";
import { AscensionDb } from "../src/persistence/db.ts";
import { addAttempts, exportSave, importSave, loadAll, newPlayer, parseSave, resetAll, savePlayer } from "../src/persistence/save.ts";

let db: AscensionDb;
let n = 0;
beforeEach(() => {
  db = new AscensionDb(`test-${n++}`);
});
afterEach(async () => {
  await db.delete();
});

const attempt = { itemId: "q1", objectives: ["FL-1.1.1"], kLevel: "K1" as const, correct: true, firstTry: true, hintUsed: false, activity: "lesson" as const, at: "2026-01-01T00:00:00.000Z" };

describe("save files", () => {
  it("round-trips export -> parse -> import into a fresh database", async () => {
    await savePlayer(db, { ...newPlayer("Ada", "crest-tower", "maleAdventurer"), xp: 130 });
    await addAttempts(db, [attempt, { ...attempt, itemId: "q2", correct: false }]);
    const save = await exportSave(db, new Date("2026-02-01T00:00:00Z"));

    const parsed = parseSave(JSON.stringify(save));
    expect(parsed.ok).toBe(true);

    const other = new AscensionDb(`test-${n++}`);
    await savePlayer(other, newPlayer("Someone else", "crest-sword"));
    await importSave(other, (parsed as { ok: true; save: typeof save }).save);
    const loaded = await loadAll(other);
    expect(loaded.player?.name).toBe("Ada");
    expect(loaded.player?.xp).toBe(130);
    expect(loaded.attempts.map((a) => a.itemId).sort()).toEqual(["q1", "q2"]);
    await other.delete();
  });

  it("rejects non-JSON, foreign files, newer versions and damaged data", () => {
    expect(parseSave("not json")).toEqual({ ok: false, error: "This file is not valid JSON." });
    expect(parseSave('{"hello":1}')).toMatchObject({ ok: false, error: expect.stringMatching(/not a QA Ascension save/) });
    expect(parseSave('{"format":"qa-ascension-save","saveVersion":99}')).toMatchObject({ ok: false, error: expect.stringMatching(/newer app version/) });
    expect(parseSave('{"format":"qa-ascension-save","saveVersion":1,"player":{}}')).toMatchObject({ ok: false, error: expect.stringMatching(/damaged/) });
  });

  it("refuses to export when there is no player", async () => {
    await expect(exportSave(db)).rejects.toThrow(/no saved game/);
  });

  it("reset clears everything", async () => {
    await savePlayer(db, newPlayer("Ada", "crest-tower", "maleAdventurer"));
    await addAttempts(db, [attempt]);
    await resetAll(db);
    expect(await loadAll(db)).toEqual({ player: null, attempts: [], flags: [] });
  });
});

describe("upgrades from save format 1", () => {
  // A real version-1 export: hand-drawn crests ("crest-owl") and no avatar field.
  const v1 = {
    format: "qa-ascension-save",
    saveVersion: 1,
    exportedAt: "2026-12-13T00:00:00.000Z",
    player: { ...newPlayer("Ada", "crest-owl"), avatar: undefined },
    attempts: [attempt],
    flags: [],
  };

  it("imports a version-1 save file, renaming the crest and adding the default avatar", () => {
    const parsed = parseSave(JSON.stringify(v1));
    expect(parsed.ok).toBe(true);
    const save = (parsed as { ok: true; save: { saveVersion: number; player: { crest: string; avatar: string } } }).save;
    expect(save.saveVersion).toBe(2);
    expect(save.player.crest).toBe("crest-tower");
    expect(save.player.avatar).toBe("femaleAdventurer");
  });

  it.each([
    ["crest-owl", "crest-tower"],
    ["crest-key", "crest-sword"],
    ["crest-compass", "crest-bow"],
    ["crest-shield", "crest-shield"],
  ])("maps the old %s crest to %s", (from, to) => {
    const parsed = parseSave(JSON.stringify({ ...v1, player: { ...v1.player, crest: from } }));
    expect((parsed as { ok: true; save: { player: { crest: string } } }).save.player.crest).toBe(to);
  });

  it("upgrades a version-1 browser database in place, keeping progress", async () => {
    const name = `test-${n++}`;
    const old = new Dexie(name);
    old.version(1).stores({ player: "id", attempts: "++id, itemId, at", flags: "++id, at" });
    await old.table("player").put({ ...v1.player, crest: "crest-compass", xp: 240 });
    await old.table("attempts").add(attempt);
    old.close();

    const upgraded = new AscensionDb(name);
    const loaded = await loadAll(upgraded);
    expect(loaded.player).toMatchObject({ name: "Ada", crest: "crest-bow", avatar: "femaleAdventurer", xp: 240 });
    expect(loaded.attempts).toHaveLength(1);
    await upgraded.delete();
  });
});

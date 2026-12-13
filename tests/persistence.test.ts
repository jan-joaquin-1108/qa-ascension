import { afterEach, beforeEach, describe, expect, it } from "vitest";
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
    await savePlayer(db, { ...newPlayer("Ada", "crest-owl"), xp: 130 });
    await addAttempts(db, [attempt, { ...attempt, itemId: "q2", correct: false }]);
    const save = await exportSave(db, new Date("2026-02-01T00:00:00Z"));

    const parsed = parseSave(JSON.stringify(save));
    expect(parsed.ok).toBe(true);

    const other = new AscensionDb(`test-${n++}`);
    await savePlayer(other, newPlayer("Someone else", "crest-key"));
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
    await savePlayer(db, newPlayer("Ada", "crest-owl"));
    await addAttempts(db, [attempt]);
    await resetAll(db);
    expect(await loadAll(db)).toEqual({ player: null, attempts: [], flags: [] });
  });
});

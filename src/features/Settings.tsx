import { useState } from "react";
import { navigate } from "../app/router.ts";
import { useGame } from "../app/store.tsx";
import { AppName, Button, Callout, Field, FileButton, PageTitle, Panel, Select, TextInput } from "../components/ui.tsx";
import { parseSave, saveFileName } from "../persistence/save.ts";
import type { SaveFile } from "../schemas/save.ts";
import { setSoundOn, soundOn } from "../app/sound.ts";
import { readThemePreference, setThemePreference, type ThemePreference } from "../app/theme.ts";

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Settings() {
  const game = useGame();
  const { player, flags } = game;
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pendingImport, setPendingImport] = useState<SaveFile | null>(null);
  const [confirmReset, setConfirmReset] = useState("");
  const [theme, setTheme] = useState(readThemePreference);
  const [sound, setSound] = useState(soundOn);

  const onExport = async () => {
    try {
      const save = await game.exportSave();
      download(saveFileName(save), save);
      setMessage({ tone: "ok", text: "Save file downloaded. Keep it somewhere safe." });
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : String(e) });
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const result = parseSave(await file.text());
    if (!result.ok) return setMessage({ tone: "error", text: result.error });
    setMessage(null);
    setPendingImport(result.save);
  };

  return (
    <>
      <PageTitle eyebrow="The camp" title="Settings & saves" />

      {message && (
        <p role={message.tone === "error" ? "alert" : "status"} className={`mb-5 rounded-xl p-3 ${message.tone === "error" ? "bg-danger/10 text-danger" : "bg-success/10 text-success"}`}>
          {message.text}
        </p>
      )}

      <Panel className="mb-5">
        <h2 className="text-xl text-ink">Comfort</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label="Colour theme">
            <Select
              value={theme}
              onChange={(e) => {
                const pref = e.target.value as ThemePreference;
                setTheme(pref);
                setThemePreference(pref);
              }}
            >
              <option value="system">Follow my device setting</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </Select>
          </Field>
          <Field label="Sound effects">
            <Select
              value={sound ? "on" : "off"}
              onChange={(e) => {
                const on = e.target.value === "on";
                setSound(on);
                setSoundOn(on);
              }}
            >
              <option value="on">On</option>
              <option value="off">Off</option>
            </Select>
          </Field>
          {player && (
            <Field label="Animations">
              <Select value={player.settings.reducedMotion} onChange={(e) => game.updateSettings({ reducedMotion: e.target.value as "system" | "on" | "off" })}>
                <option value="system">Follow my device setting</option>
                <option value="on">Reduce motion</option>
                <option value="off">Show animations</option>
              </Select>
            </Field>
          )}
        </div>
        <p className="mt-3 text-sm text-ink-muted">The colour theme and sound setting are saved on this device only.</p>
      </Panel>

      <Panel className="mb-5">
        <h2 className="text-xl text-ink">Your save</h2>
        <p className="mt-2 text-sm text-ink-soft">
          Progress saves automatically in this browser, on this device only. Browsers can clear site data (for example when storage runs
          low or you clear browsing data), and nothing syncs between devices. Export a save file now and then to keep a backup or to
          move to another device.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={onExport} disabled={!player}>
            Export save file
          </Button>
          <FileButton accept="application/json,.json" onFile={onFile}>
            Import save file
          </FileButton>
        </div>

        {pendingImport && (
          <Callout tone="strong" role="alertdialog" aria-labelledby="import-title" className="mt-4">
            <h3 id="import-title" className="text-lg text-ink">
              Replace current progress?
            </h3>
            <p className="mt-1 text-sm text-ink-soft">
              This save belongs to <strong>{pendingImport.player.name}</strong> ({pendingImport.player.xp} XP, exported{" "}
              {new Date(pendingImport.exportedAt).toLocaleString()}). Importing replaces everything saved on this device
              {player ? `, including ${player.name}'s progress` : ""}.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                onClick={async () => {
                  await game.importSave(pendingImport);
                  setPendingImport(null);
                  setMessage({ tone: "ok", text: `Save restored. Welcome back, ${pendingImport.player.name}.` });
                }}
              >
                Replace and import
              </Button>
              <Button variant="ghost" onClick={() => setPendingImport(null)}>
                Cancel
              </Button>
            </div>
          </Callout>
        )}
      </Panel>

      <Panel className="mb-5">
        <h2 className="text-xl text-ink">Content reports</h2>
        {flags.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">You haven't reported any content. Use “Report a problem” on a lesson or challenge if something looks wrong.</p>
        ) : (
          <>
            <ul className="mt-2 space-y-2 text-sm">
              {flags.map((f) => (
                <li key={f.id} className="rounded-lg bg-inset/70 px-3 py-2">
                  <span className="font-mono text-xs text-ink-muted">{f.target.id} (rev {f.target.revision})</span> · {f.reason}
                  {f.note && <span className="block text-ink-soft">{f.note}</span>}
                </li>
              ))}
            </ul>
            <Button variant="secondary" className="mt-3" onClick={() => download(`pagsubok-content-reports-${new Date().toISOString().slice(0, 10)}.json`, flags)}>
              Export reports
            </Button>
          </>
        )}
      </Panel>

      {player && (
        <Panel className="mb-5 border-danger/40">
          <h2 className="text-xl text-danger">Reset progress</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Deletes {player.name}'s profile, experience, rewards and answer history from this device. This cannot be undone. Export a save
            first if you might want it back.
          </p>
          <label className="mt-3 block max-w-xs text-sm">
            <span className="mb-1 block">
              Type <strong>RESET</strong> to confirm
            </span>
            <TextInput value={confirmReset} onChange={(e) => setConfirmReset(e.target.value)} />
          </label>
          <Button
            variant="danger"
            className="mt-3"
            disabled={confirmReset !== "RESET"}
            onClick={async () => {
              await game.resetProgress();
              setConfirmReset("");
              navigate("");
            }}
          >
            Delete all progress
          </Button>
        </Panel>
      )}

      <Panel>
        <h2 className="text-xl text-ink">About</h2>
        <p className="mt-2 text-sm text-ink-soft">
          <AppName /> is a personal study aid built on the official ISTQB® syllabi. It is not affiliated with or endorsed by ISTQB®.
          Lessons and questions are original and cite the syllabus sections they are based on. Progress in this game is not a
          certification, and passing its challenges does not guarantee passing an ISTQB® exam.
        </p>
      </Panel>
    </>
  );
}

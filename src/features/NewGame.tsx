import { useState, type FormEvent } from "react";
import { navigate } from "../app/router.ts";
import { useGame } from "../app/store.tsx";
import { Button, LinkButton, PageTitle, Panel } from "../components/ui.tsx";
import { CRESTS } from "../game/progression.ts";
import { Emblem } from "../components/Emblem.tsx";

export function NewGame() {
  const { player, createPlayer } = useGame();
  const [name, setName] = useState("");
  const [crest, setCrest] = useState(CRESTS[0]!.id);
  const [busy, setBusy] = useState(false);

  if (player)
    return (
      <Panel>
        <h1 className="text-2xl">You already have an adventurer</h1>
        <p className="mt-2 text-mist-300">
          {player.name}'s journey is saved on this device. To start over, export your save first, then reset progress in Settings.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton to="campaigns">Continue as {player.name}</LinkButton>
          <LinkButton to="settings" variant="secondary">
            Settings
          </LinkButton>
        </div>
      </Panel>
    );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    await createPlayer(name, crest);
    navigate("campaigns");
  };

  return (
    <>
      <PageTitle eyebrow="A new journey" title="Who sets out today?" />
      <Panel>
        <form onSubmit={submit} className="space-y-6">
          <div>
            <label htmlFor="player-name" className="mb-2 block font-semibold">
              Adventurer name
            </label>
            <input
              id="player-name"
              autoComplete="nickname"
              maxLength={24}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-night-600 bg-night-950 px-4 text-lg text-mist-200 placeholder:text-mist-400"
              placeholder="e.g. Ada the Vigilant"
            />
          </div>
          <fieldset>
            <legend className="mb-2 font-semibold">Choose your crest</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {CRESTS.map((c) => (
                <label key={c.id} className={`flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border p-3 text-center has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-300 ${crest === c.id ? "border-gold-400 bg-gold-400/10" : "border-night-600 bg-night-900/60 hover:border-mist-400"}`}>
                  <input type="radio" name="crest" value={c.id} checked={crest === c.id} onChange={() => setCrest(c.id)} className="sr-only" />
                  <Emblem id={c.id} className="size-8 text-gold-300" />
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-xs text-mist-400">{c.description}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" disabled={!name.trim() || busy} className="w-full sm:w-auto">
            Set out
          </Button>
        </form>
      </Panel>
    </>
  );
}

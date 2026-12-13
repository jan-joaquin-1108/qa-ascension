import { useState, type FormEvent } from "react";
import { navigate } from "../app/router.ts";
import { useGame } from "../app/store.tsx";
import { Button, ChoiceTile, LinkButton, PageTitle, Panel, TextInput } from "../components/ui.tsx";
import { CRESTS } from "../game/progression.ts";
import { DEFAULT_AVATAR, type Avatar as AvatarData } from "../schemas/save.ts";
import { Emblem } from "../components/Emblem.tsx";
import { Avatar, AvatarPicker } from "../components/Avatar.tsx";

export function NewGame() {
  const { player, createPlayer } = useGame();
  const [name, setName] = useState("");
  const [crest, setCrest] = useState(CRESTS[0]!.id);
  const [avatar, setAvatar] = useState<AvatarData>(DEFAULT_AVATAR);
  const [busy, setBusy] = useState(false);

  if (player)
    return (
      <Panel>
        <h1 className="text-2xl">You already have an adventurer</h1>
        <p className="mt-2 text-ink-soft">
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
    await createPlayer(name, crest, avatar);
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
            <TextInput
              size="lg"
              id="player-name"
              autoComplete="nickname"
              maxLength={24}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ada the Vigilant"
            />
          </div>
          <section aria-labelledby="build-title">
            <h2 id="build-title" className="mb-2 font-sans text-base font-semibold">
              Build your adventurer
            </h2>
            <div className="mb-4 flex justify-center rounded-xl bg-inset py-3">
              <Avatar avatar={avatar} className="h-28" />
            </div>
            <AvatarPicker value={avatar} onChange={setAvatar} />
          </section>
          <fieldset>
            <legend className="mb-2 font-semibold">Choose your crest</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {CRESTS.map((c) => (
                <ChoiceTile key={c.id} name="crest" value={c.id} checked={crest === c.id} onChange={() => setCrest(c.id)} className="min-h-24">
                  <Emblem id={c.id} className="size-8 text-ink" />
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-xs text-ink-muted">{c.description}</span>
                </ChoiceTile>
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

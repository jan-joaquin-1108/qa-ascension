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
  const [step, setStep] = useState(0);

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

  // One decision per screen: name, then look, then crest.
  const STEPS = ["What should we call you?", "Build your adventurer", "Choose your crest"] as const;
  const last = step === STEPS.length - 1;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!last) return setStep(step + 1);
    setBusy(true);
    await createPlayer(name, crest, avatar);
    navigate("campaigns");
  };

  return (
    <form onSubmit={submit} key={step} className="animate-rise">
      <PageTitle eyebrow={`New journey · step ${step + 1} of ${STEPS.length}`} title={STEPS[step]!} focus />

      {step === 0 && (
        <Panel>
          <label htmlFor="player-name" className="mb-3 block text-lg font-semibold">
            Adventurer name
          </label>
          <TextInput size="lg" id="player-name" autoComplete="nickname" maxLength={24} required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ada the Vigilant" />
          <p className="mt-3 text-ink-muted">Shown on your profile. You can change it later.</p>
        </Panel>
      )}

      {step === 1 && (
        <Panel>
          <div className="mb-6 flex justify-center rounded-lg bg-inset py-4">
            <Avatar avatar={avatar} peek="loop" className="h-36 sm:h-44" />
          </div>
          <AvatarPicker value={avatar} onChange={setAvatar} />
        </Panel>
      )}

      {step === 2 && (
        <Panel>
          <fieldset>
            <legend className="sr-only">Crest</legend>
            <div className="grid grid-cols-2 gap-3">
              {CRESTS.map((c) => (
                <ChoiceTile key={c.id} name="crest" value={c.id} checked={crest === c.id} onChange={() => setCrest(c.id)} className="min-h-32">
                  <Emblem id={c.id} className="size-10 text-ink" />
                  <span className="text-lg font-semibold">{c.name}</span>
                  <span className="text-sm text-ink-muted">{c.description}</span>
                </ChoiceTile>
              ))}
            </div>
          </fieldset>
        </Panel>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!name.trim() || busy} className="grow sm:grow-0">
          {last ? "Set out" : "Next"}
        </Button>
        {step > 0 && (
          <Button variant="secondary" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        )}
      </div>
    </form>
  );
}

import { useGame } from "../app/store.tsx";
import { Badge, Coin, Field, LinkButton, PageTitle, Panel, ProgressBar, Select, Tile } from "../components/ui.tsx";
import { Emblem, GameIcon } from "../components/Emblem.tsx";
import { Avatar, AvatarPicker } from "../components/Avatar.tsx";
import { content } from "../content/load.ts";
import { ACHIEVEMENTS, CRESTS, levelFromXp, UNLOCKABLE_COSMETICS } from "../game/progression.ts";
import { MASTERY_RULES, objectiveMastery } from "../learning/mastery.ts";
import { MASTERY_LABEL } from "./mastery-ui.tsx";

export type ProfileSection = "appearance" | "achievements" | "mastery";

export function Profile({ section }: { section?: ProfileSection }) {
  const { player, attempts, updatePlayer } = useGame();
  if (!player)
    return (
      <Panel>
        <h1 className="text-2xl">No adventurer yet</h1>
        <LinkButton to="new" className="mt-4">
          Begin your journey
        </LinkButton>
      </Panel>
    );
  const lv = levelFromXp(player.xp);
  const equipped = UNLOCKABLE_COSMETICS.find((c) => c.id === player.equippedCosmetic);

  const masteredCount = content.packages.reduce((n, pkg) => n + pkg.syllabus.learningObjectives.filter((lo) => objectiveMastery(lo, attempts).level === "mastered").length, 0);
  const objectiveCount = content.packages.reduce((n, pkg) => n + pkg.syllabus.learningObjectives.length, 0);

  if (section === "appearance")
    return (
      <>
        <PageTitle eyebrow={player.name} title="Appearance" />
      <Panel className="mb-5">
        <div>
          <AvatarPicker value={player.avatar} onChange={(avatar) => updatePlayer({ avatar })} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Crest">
            <Select value={player.crest} onChange={(e) => updatePlayer({ crest: e.target.value })}>
              {CRESTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Title">
            <Select value={player.title} onChange={(e) => updatePlayer({ title: e.target.value })}>
              {player.unlockedTitles.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field label="Equipped item">
            <Select
              value={player.equippedCosmetic ?? ""}
              onChange={(e) => updatePlayer({ equippedCosmetic: e.target.value || null })}
              disabled={player.unlockedCosmetics.length === 0}
            >
              <option value="">None</option>
              {UNLOCKABLE_COSMETICS.filter((c) => player.unlockedCosmetics.includes(c.id)).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Panel>
      </>
    );

  if (section === "achievements")
    return (
      <>
        <PageTitle eyebrow={player.name} title="Achievements">
          {Object.keys(player.achievements).length} of {ACHIEVEMENTS.length} earned
        </PageTitle>
      <Panel className="mb-5">
        <ul className="grid gap-3 sm:grid-cols-2">
          {ACHIEVEMENTS.map((a) => {
            const earned = player.achievements[a.id];
            return (
              <li key={a.id}>
                <Tile tone={earned ? "earned" : "locked"} className="h-full p-4">
                <p className="flex items-center gap-2 font-display text-lg">
                  <GameIcon name={earned ? (a.id === "flawless-quest" ? "crown_b" : "flag_triangle") : "lock_closed"} className={`size-7 ${earned ? "text-reward-ink" : "text-ink-muted"}`} />
                  <span className="flex-1">{a.name}</span>
                  {earned ? <Badge tone="reward">Earned</Badge> : <Badge>Locked</Badge>}
                </p>
                <p className="text-sm text-ink-soft">{a.description}</p>
                {earned && <p className="mt-1 text-xs text-ink-muted">Earned {new Date(earned).toLocaleDateString()}</p>}
                </Tile>
              </li>
            );
          })}
        </ul>
      </Panel>
      </>
    );

  if (section === "mastery")
    return (
      <>
        <PageTitle eyebrow={player.name} title="Knowledge mastery">
          How well you know each official learning objective.
        </PageTitle>
      {content.packages.map((pkg) => {
        const studied = pkg.syllabus.learningObjectives.map((lo) => ({ lo, m: objectiveMastery(lo, attempts) }));
        const withContent = new Set(pkg.lessons.flatMap((l) => l.learningObjectives));
        const counts = (level: string) => studied.filter((s) => s.m.level === level).length;
        return (
          <Panel key={pkg.syllabus.id} className="mb-5">
            <h2 className="text-2xl text-ink">{pkg.syllabus.shortName} {pkg.syllabus.version}</h2>
            <p className="mt-1 text-ink-soft">
              {counts("mastered")} mastered · {counts("proficient")} proficient · {counts("learning")} learning ·{" "}
              {counts("not-started")} not started, of {studied.length} learning objectives ({withContent.size} have quests so far).
            </p>
            <div className="mt-3 overflow-x-auto rounded-lg" tabIndex={0} role="region" aria-label="Mastery by learning objective">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Mastery per learning objective</caption>
                <thead className="text-ink-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-semibold">Objective</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Level</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Evidence</th>
                  </tr>
                </thead>
                <tbody>
                  {studied
                    .filter((s) => withContent.has(s.lo.id) || s.m.level !== "not-started")
                    .map(({ lo, m }) => (
                      <tr key={lo.id} className="border-t border-line">
                        <td className="py-2 pr-3">
                          <span className="font-mono text-xs text-ink-muted">{lo.id} ({lo.kLevel})</span>
                          <span className="block">{lo.text}</span>
                        </td>
                        <td className="py-2 pr-3">{MASTERY_LABEL[m.level]}</td>
                        <td className="py-2 pr-3 text-ink-muted">
                          {m.distinctItems ? `${Math.round(m.score * 100)}% of ${m.distinctItems} question${m.distinctItems === 1 ? "" : "s"}` : "None yet"}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <details className="mt-4 text-sm text-ink-soft">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold text-ink underline underline-offset-4">How mastery is calculated</summary>
              <p className="mt-2">
                Each question counts once: by your most recent first answer to it. Second tries and repeats of the same question don't add
                evidence. <strong>Proficient</strong> needs at least {MASTERY_RULES.proficientMinItems} different questions with
                {" "}{MASTERY_RULES.proficientScore * 100}% or more correct, including one at the objective's K-level.{" "}
                <strong>Mastered</strong> also needs a correct first answer at least {MASTERY_RULES.delayedRecallDays} days after you
                first met the objective. This is a study guide, not a prediction of exam results.
              </p>
            </details>
          </Panel>
        );
      })}
      </>
    );

  // The hub: who you are and how far you've come, with one door to each detail.
  return (
    <>
      <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
        <Avatar avatar={player.avatar} pose="photo" peek="loop" className="h-44 sm:h-52" />
        <h1 className="mt-4 text-4xl leading-[1.1] text-ink sm:text-6xl">{player.name}</h1>
        <p className="mt-3 flex items-center gap-3 text-lg text-ink-soft sm:text-xl">
          <span className="grid size-10 place-items-center rounded-full bg-panel text-ink">
            <Emblem id={player.crest} className="size-6" title={`Crest: ${CRESTS.find((c) => c.id === player.crest)?.name ?? ""}`} />
          </span>
          {player.title}
          {equipped && (
            <span className="grid size-10 place-items-center rounded-full bg-panel text-ink">
              <Emblem id={equipped.id} className="size-6" title={`Item: ${equipped.name}`} />
            </span>
          )}
        </p>
      </div>

      <Panel className="mb-5">
        <p className="font-display text-3xl text-ink">Level {lv.level}</p>
        <div className="mt-3">
          <ProgressBar value={lv.intoLevel} max={lv.levelSpan} label={`Experience toward level ${lv.level + 1}`} />
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-ink-muted">
          <Coin />
          {player.xp} XP total · {lv.toNext} XP to level {lv.level + 1}
        </p>
        <p className="mt-4 text-sm text-ink-muted">Experience reflects time and effort spent, not knowledge. Knowledge mastery is tracked separately.</p>
      </Panel>

      <nav aria-label="Profile" className="grid gap-3">
        <Tile to="profile/mastery" className="p-5">
          <span className="block font-display text-2xl text-ink">Knowledge mastery</span>
          <span className="mt-1 block text-ink-soft">
            {masteredCount} of {objectiveCount} learning objectives mastered
          </span>
        </Tile>
        <Tile to="profile/achievements" className="p-5">
          <span className="block font-display text-2xl text-ink">Achievements</span>
          <span className="mt-1 block text-ink-soft">
            {Object.keys(player.achievements).length} of {ACHIEVEMENTS.length} earned
          </span>
        </Tile>
        <Tile to="profile/appearance" className="p-5">
          <span className="block font-display text-2xl text-ink">Appearance</span>
          <span className="mt-1 block text-ink-soft">Your adventurer, crest, title and item</span>
        </Tile>
        <Tile to="glossary" className="p-5">
          <span className="block font-display text-2xl text-ink">Glossary</span>
          <span className="mt-1 block text-ink-soft">Every term explained in plain words</span>
        </Tile>
      </nav>
    </>
  );
}

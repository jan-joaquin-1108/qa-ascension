import { useGame } from "../app/store.tsx";
import { Badge, Field, LinkButton, PageTitle, Panel, ProgressBar, Select, Tile } from "../components/ui.tsx";
import { Avatar, Emblem, GameIcon } from "../components/Emblem.tsx";
import type { AvatarId } from "../schemas/save.ts";
import { content } from "../content/load.ts";
import { ACHIEVEMENTS, AVATARS, CRESTS, levelFromXp, UNLOCKABLE_COSMETICS } from "../game/progression.ts";
import { MASTERY_RULES, objectiveMastery } from "../learning/mastery.ts";
import { MASTERY_LABEL } from "./mastery-ui.tsx";

export function Profile() {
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

  return (
    <>
      <PageTitle eyebrow="Adventurer" title={player.name}>
        <span className="text-accent-ink">{player.title}</span>
      </PageTitle>

      <Panel className="mb-5">
        <div className="flex items-center gap-4">
          <div aria-hidden="true" className="relative shrink-0 rounded-xl bg-inset px-2 pt-2">
            <Avatar id={player.avatar} className="h-28" />
            <span className="absolute -bottom-2 -left-2 grid size-10 place-items-center rounded-full bg-inset text-accent-ink ring-2 ring-accent">
              <Emblem id={player.crest} className="size-6" />
            </span>
            {equipped && (
              <span className="absolute -bottom-2 -right-2 grid size-10 place-items-center rounded-full bg-inset text-accent-ink ring-2 ring-accent">
                <Emblem id={equipped.id} className="size-6" />
              </span>
            )}
          </div>
          <div className="flex-1">
            <p className="font-display text-2xl text-ink">Level {lv.level}</p>
            <ProgressBar tone="reward" value={lv.intoLevel} max={lv.levelSpan} label={`Experience toward level ${lv.level + 1}`} />
            <p className="mt-1 text-sm text-ink-muted">
              {player.xp} XP total · {lv.toNext} XP to level {lv.level + 1}
            </p>
          </div>
        </div>
        <p className="mt-4 text-xs text-ink-muted">Experience reflects time and effort spent, not knowledge. See knowledge mastery below.</p>
      </Panel>

      <Panel className="mb-5">
        <h2 className="text-xl text-ink">Appearance</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label="Adventurer">
            <Select value={player.avatar} onChange={(e) => updatePlayer({ avatar: e.target.value as AvatarId })}>
              {AVATARS.map((a, i) => (
                <option key={a.id} value={a.id}>
                  {a.name} {i + 1}
                </option>
              ))}
            </Select>
          </Field>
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

      <Panel className="mb-5">
        <h2 className="text-xl text-ink">Achievements</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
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

      {content.packages.map((pkg) => {
        const studied = pkg.syllabus.learningObjectives.map((lo) => ({ lo, m: objectiveMastery(lo, attempts) }));
        const withContent = new Set(pkg.lessons.flatMap((l) => l.learningObjectives));
        const counts = (level: string) => studied.filter((s) => s.m.level === level).length;
        return (
          <Panel key={pkg.syllabus.id} className="mb-5">
            <h2 className="text-xl text-ink">Knowledge mastery · {pkg.syllabus.shortName} {pkg.syllabus.version}</h2>
            <p className="mt-1 text-sm text-ink-soft">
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
              <summary className="min-h-11 cursor-pointer py-2 text-accent-ink">How mastery is calculated</summary>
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
}

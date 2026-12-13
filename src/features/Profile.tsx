import { useGame } from "../app/store.tsx";
import { Badge, LinkButton, PageTitle, Panel, ProgressBar } from "../components/ui.tsx";
import { Emblem } from "../components/Emblem.tsx";
import { content } from "../content/load.ts";
import { ACHIEVEMENTS, CRESTS, levelFromXp, UNLOCKABLE_COSMETICS } from "../game/progression.ts";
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
        <span className="text-gold-300">{player.title}</span>
      </PageTitle>

      <Panel className="mb-5">
        <div className="flex items-center gap-4">
          <div aria-hidden="true" className="relative grid size-20 shrink-0 place-items-center rounded-full bg-night-700 text-gold-300 ring-2 ring-gold-400/60">
            <Emblem id={player.crest} className="size-10" />
            {equipped && (
              <span className="absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full bg-night-800 text-gold-300 ring-2 ring-gold-400/60">
                <Emblem id={equipped.id} className="size-5" />
              </span>
            )}
          </div>
          <div className="flex-1">
            <p className="font-display text-2xl text-mist-200">Level {lv.level}</p>
            <ProgressBar value={lv.intoLevel} max={lv.levelSpan} label={`Experience toward level ${lv.level + 1}`} />
            <p className="mt-1 text-sm text-mist-400">
              {player.xp} XP total · {lv.toNext} XP to level {lv.level + 1}
            </p>
          </div>
        </div>
        <p className="mt-4 text-xs text-mist-400">Experience reflects time and effort spent, not knowledge. See knowledge mastery below.</p>
      </Panel>

      <Panel className="mb-5">
        <h2 className="text-xl text-mist-200">Appearance</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <label className="block text-sm">
            <span className="mb-1 block font-semibold">Crest</span>
            <select value={player.crest} onChange={(e) => updatePlayer({ crest: e.target.value })} className="min-h-11 w-full rounded-lg border border-night-600 bg-night-950 px-3">
              {CRESTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-semibold">Title</span>
            <select value={player.title} onChange={(e) => updatePlayer({ title: e.target.value })} className="min-h-11 w-full rounded-lg border border-night-600 bg-night-950 px-3">
              {player.unlockedTitles.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-semibold">Equipped item</span>
            <select
              value={player.equippedCosmetic ?? ""}
              onChange={(e) => updatePlayer({ equippedCosmetic: e.target.value || null })}
              className="min-h-11 w-full rounded-lg border border-night-600 bg-night-950 px-3"
              disabled={player.unlockedCosmetics.length === 0}
            >
              <option value="">None</option>
              {UNLOCKABLE_COSMETICS.filter((c) => player.unlockedCosmetics.includes(c.id)).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Panel>

      <Panel className="mb-5">
        <h2 className="text-xl text-mist-200">Achievements</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {ACHIEVEMENTS.map((a) => {
            const earned = player.achievements[a.id];
            return (
              <li key={a.id} className={`rounded-xl border p-4 ${earned ? "border-gold-400/60 bg-gold-400/5" : "border-night-600 opacity-70"}`}>
                <p className="flex items-center justify-between gap-2 font-display text-lg">
                  {a.name} {earned ? <Badge tone="gold">Earned</Badge> : <Badge>Locked</Badge>}
                </p>
                <p className="text-sm text-mist-300">{a.description}</p>
                {earned && <p className="mt-1 text-xs text-mist-400">Earned {new Date(earned).toLocaleDateString()}</p>}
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
            <h2 className="text-xl text-mist-200">Knowledge mastery · {pkg.syllabus.shortName} {pkg.syllabus.version}</h2>
            <p className="mt-1 text-sm text-mist-300">
              {counts("mastered")} mastered · {counts("proficient")} proficient · {counts("learning")} learning ·{" "}
              {counts("not-started")} not started, of {studied.length} learning objectives ({withContent.size} have quests so far).
            </p>
            <div className="mt-3 overflow-x-auto rounded-lg" tabIndex={0} role="region" aria-label="Mastery by learning objective">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Mastery per learning objective</caption>
                <thead className="text-mist-400">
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
                      <tr key={lo.id} className="border-t border-night-600">
                        <td className="py-2 pr-3">
                          <span className="font-mono text-xs text-mist-400">{lo.id} ({lo.kLevel})</span>
                          <span className="block">{lo.text}</span>
                        </td>
                        <td className="py-2 pr-3">{MASTERY_LABEL[m.level]}</td>
                        <td className="py-2 pr-3 text-mist-400">
                          {m.distinctItems ? `${Math.round(m.score * 100)}% of ${m.distinctItems} question${m.distinctItems === 1 ? "" : "s"}` : "None yet"}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <details className="mt-4 text-sm text-mist-300">
              <summary className="min-h-11 cursor-pointer py-2 text-gold-300">How mastery is calculated</summary>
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

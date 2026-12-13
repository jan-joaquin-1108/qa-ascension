import { href } from "../app/router.ts";
import { useGame } from "../app/store.tsx";
import { Badge, PageTitle, Panel } from "../components/ui.tsx";
import { content } from "../content/load.ts";
import { objectiveMastery } from "../learning/mastery.ts";
import { MasteryBadge } from "./mastery-ui.tsx";

export function CampaignMap({ syllabus }: { syllabus: string }) {
  const { player, attempts } = useGame();
  const pkg = content.packages.find((p) => p.syllabus.id === syllabus);
  if (!pkg)
    return (
      <Panel>
        <h1 className="text-2xl">This realm is not charted yet</h1>
        <p className="mt-2 text-mist-300">No validated content exists for this syllabus yet.</p>
      </Panel>
    );
  const { syllabus: s } = pkg;
  return (
    <>
      <PageTitle eyebrow={`${s.shortName} · syllabus ${s.version}`} title={s.campaign.name}>
        {s.campaign.tagline}
      </PageTitle>
      <ol className="space-y-5">
        {s.chapters.map((ch) => (
          <li key={ch.number}>
            <Panel>
              <p className="text-sm font-semibold uppercase tracking-[0.15em] text-gold-400">Area {ch.number}</p>
              <h2 className="text-2xl text-mist-200">{ch.areaName}</h2>
              <p className="text-sm text-mist-400">
                Chapter {ch.number}: {ch.title} · {ch.minutes} min of syllabus study time
              </p>
              <ul className="mt-4 space-y-2">
                {ch.sections.map((sec) => {
                  // A long section can be split into several quests; show them in id order.
                  const lessons = pkg.lessons.filter((l) => l.section === sec.id).sort((a, b) => a.id.localeCompare(b.id));
                  const los = s.learningObjectives.filter((lo) => lo.section === sec.id);
                  if (!lessons.length)
                    return (
                      <li key={sec.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-night-600 px-4 py-3 text-mist-400">
                        <span>
                          {sec.id} {sec.title}
                        </span>
                        <span className="text-xs">Uncharted · {los.length} objective{los.length === 1 ? "" : "s"}</span>
                      </li>
                    );
                  return lessons.map((lesson) => {
                    const record = player?.lessons[lesson.id];
                    const lessonLos = los.filter((lo) => lesson.learningObjectives.includes(lo.id));
                    return (
                    <li key={lesson.id}>
                      <a href={href(`lesson/${lesson.id}`)} className="block rounded-xl border border-gold-400/50 bg-night-900/60 px-4 py-3 no-underline transition-colors hover:border-gold-300 hover:bg-night-700/70">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <span className="block text-xs font-semibold uppercase tracking-wide text-gold-400">Quest · {lesson.minutes} min</span>
                            <span className="block font-display text-lg text-mist-200">{lesson.questName}</span>
                            <span className="block text-sm text-mist-300">
                              {sec.id} {lessons.length > 1 ? lesson.title : sec.title}
                            </span>
                          </span>
                          {record ? (
                            <Badge tone="emerald">
                              Completed · best {record.bestFirstTryCorrect}/{record.total}
                            </Badge>
                          ) : (
                            <Badge tone="gold">New</Badge>
                          )}
                        </span>
                        <span className="mt-2 flex flex-wrap gap-2">
                          {lessonLos.map((lo) => (
                            <MasteryBadge key={lo.id} id={lo.id} level={objectiveMastery(lo, attempts).level} />
                          ))}
                        </span>
                      </a>
                    </li>
                    );
                  });
                })}
              </ul>
            </Panel>
          </li>
        ))}
      </ol>
      <p className="mt-8 text-xs leading-relaxed text-mist-400">{s.attribution}</p>
    </>
  );
}

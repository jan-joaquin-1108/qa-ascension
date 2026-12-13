import { useId, useState, type ReactNode } from "react";
import { GameIcon } from "../components/Emblem.tsx";
import { useGame } from "../app/store.tsx";
import { Badge, Eyebrow, PageTitle, Panel, Tile } from "../components/ui.tsx";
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
        <p className="mt-2 text-ink-soft">No validated content exists for this syllabus yet.</p>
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
            <Area
              storageKey={`${s.id}-${s.version}-area-${ch.number}`}
              heading={
                <>
                  <Eyebrow>Area {ch.number}</Eyebrow>
                  <span className="block font-display text-2xl font-bold text-ink">{ch.areaName}</span>
                  <span className="block text-sm text-ink-muted">
                    Chapter {ch.number}: {ch.title} · {ch.minutes} min of syllabus study time
                  </span>
                  <span className="mt-1 block text-sm text-ink-soft">{progress(pkg.lessons.filter((l) => ch.sections.some((sec) => sec.id === l.section)).map((l) => !!player?.lessons[l.id]))}</span>
                </>
              }
            >
              <ul className="space-y-2">
                {ch.sections.map((sec) => {
                  // A long section can be split into several quests; show them in id order.
                  const lessons = pkg.lessons.filter((l) => l.section === sec.id).sort((a, b) => a.id.localeCompare(b.id));
                  const los = s.learningObjectives.filter((lo) => lo.section === sec.id);
                  if (!lessons.length)
                    return (
                      <li key={sec.id}>
                        <Tile tone="uncharted" className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          {sec.id} {sec.title}
                        </span>
                        <span className="text-xs">Uncharted · {los.length} objective{los.length === 1 ? "" : "s"}</span>
                        </Tile>
                      </li>
                    );
                  return lessons.map((lesson) => {
                    const record = player?.lessons[lesson.id];
                    const lessonLos = los.filter((lo) => lesson.learningObjectives.includes(lo.id));
                    return (
                    <li key={lesson.id}>
                      <Tile to={`lesson/${lesson.id}`}>
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <Eyebrow size="xs" className="flex items-center gap-1.5"><GameIcon name="book_open" className="size-4" /> Quest · {lesson.minutes} min</Eyebrow>
                            <span className="block font-display text-lg text-ink">{lesson.questName}</span>
                            <span className="block text-sm text-ink-soft">
                              {sec.id} {lessons.length > 1 ? lesson.title : sec.title}
                            </span>
                          </span>
                          {record ? (
                            <Badge tone="success">
                              Completed · best {record.bestFirstTryCorrect}/{record.total}
                            </Badge>
                          ) : (
                            <Badge tone="info">New</Badge>
                          )}
                        </span>
                        <span className="mt-2 flex flex-wrap gap-2">
                          {lessonLos.map((lo) => (
                            <MasteryBadge key={lo.id} id={lo.id} level={objectiveMastery(lo, attempts).level} />
                          ))}
                        </span>
                      </Tile>
                    </li>
                    );
                  });
                })}
              </ul>
            </Area>
          </li>
        ))}
      </ol>
      <p className="mt-8 text-xs leading-relaxed text-ink-muted">{s.attribution}</p>
    </>
  );
}

function progress(done: boolean[]) {
  if (!done.length) return "Uncharted: no quests yet";
  const n = done.filter(Boolean).length;
  return `${n} of ${done.length} quest${done.length === 1 ? "" : "s"} completed`;
}

const opened = (key: string) => {
  try {
    return sessionStorage.getItem(`qa-ascension-open-${key}`) === "1";
  } catch {
    return false;
  }
};

/** An area panel that opens and closes from its heading. Closed by default so the map fits on
 *  one screen; what the player opens is remembered for the browser session (coming back from a
 *  lesson keeps it open). */
function Area({ storageKey, heading, children }: { storageKey: string; heading: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(() => opened(storageKey));
  const id = useId();
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try {
      if (next) sessionStorage.setItem(`qa-ascension-open-${storageKey}`, "1");
      else sessionStorage.removeItem(`qa-ascension-open-${storageKey}`);
    } catch {
      // Storage blocked (private mode): it just won't be remembered.
    }
  };
  return (
    <Panel>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
          data-sound={open ? "close" : "open"}
          className="flex w-full items-start justify-between gap-4 rounded-lg text-left font-sans font-normal tracking-normal"
        >
          <span>{heading}</span>
          <span aria-hidden="true" className={`-mr-3 grid size-11 shrink-0 place-items-center text-ink-soft transition-transform duration-300 ${open ? "rotate-180" : ""}`}>
            <svg viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6l5 5 5-5" />
            </svg>
          </span>
        </button>
      </h2>
      <div id={id} className={`area-body ${open ? "is-open" : ""}`} inert={!open}>
        <div className="min-h-0 overflow-hidden">
          <div className="pt-4">{children}</div>
        </div>
      </div>
    </Panel>
  );
}

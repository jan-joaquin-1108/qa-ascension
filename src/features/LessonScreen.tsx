import { useEffect, useRef, useState } from "react";
import { useGame } from "../app/store.tsx";
import { Companion } from "../components/Avatar.tsx";
import { FlagButton } from "../components/FlagButton.tsx";
import { glossaryId, useGlossary } from "../components/Glossary.tsx";
import { Badge, Blocks, Button, Eyebrow, LinkButton, PageTitle, Panel, ProgressBar } from "../components/ui.tsx";
import { findLesson } from "../content/load.ts";
import type { ContentKind } from "../schemas/content.ts";

const KIND_LABEL: Record<ContentKind, { label: string; tone: "info" | "muted" }> = {
  "syllabus-concept": { label: "Syllabus concept", tone: "info" },
  "original-explanation": { label: "Explanation", tone: "muted" },
  "original-example": { label: "Original example", tone: "muted" },
  supplementary: { label: "Beyond the syllabus", tone: "muted" },
};

const STATUS_LABEL = {
  draft: "Draft, not yet checked",
  "source-checked": "Checked against the syllabus · awaiting human review",
  "human-reviewed": "Human-reviewed",
  "needs-revision": "Needs revision",
} as const;

export function LessonScreen({ lessonId }: { lessonId: string }) {
  const found = findLesson(lessonId);
  const { player } = useGame();
  const glossary = useGlossary();
  const [step, setStep] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  if (!found)
    return (
      <Panel>
        <h1 className="text-2xl">Quest not found</h1>
      </Panel>
    );
  const { pkg, lesson } = found;
  // Steps: 0 = intro (what you will learn), 1..n = one unit each, n + 1 = ready for the challenge.
  const n = lesson.units.length;
  const los = pkg.syllabus.learningObjectives.filter((lo) => lesson.learningObjectives.includes(lo.id));
  const eyebrow = `Quest · ${pkg.syllabus.shortName} §${lesson.section}`;

  if (step === 0)
    return (
      <>
        <PageTitle eyebrow={eyebrow} title={lesson.questName}>
          {lesson.title}
        </PageTitle>
        <Panel>
          <h2 className="text-2xl text-ink">Learning objectives</h2>
          <p className="mt-1 text-ink-muted">What this quest teaches, from the official syllabus.</p>
          <ul className="mt-5 space-y-4">
            {los.map((lo) => (
              <li key={lo.id}>
                <span className="block font-mono text-sm text-ink-muted">
                  {lo.id} ({lo.kLevel})
                </span>
                <span className="text-lg text-ink">{lo.text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-ink-muted">
            {n} short parts · {lesson.minutes} min · {STATUS_LABEL[lesson.verification.status]}
          </p>
        </Panel>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => setStep(1)} className="grow sm:grow-0" data-sound="book-open">
            Begin the lesson
          </Button>
          <LinkButton to={`challenge/${lesson.id}`} variant="secondary">
            Skip to the challenge
          </LinkButton>
        </div>
      </>
    );

  if (step > n)
    return (
      <>
        <PageTitle eyebrow={eyebrow} title="Ready for the challenge?" focus>
          You've finished the lesson. The challenge checks what stuck; anything you miss comes back once at the end.
        </PageTitle>
        {lesson.glossaryTerms.length > 0 && (
          <Panel className="mb-6">
            <h2 className="text-2xl text-ink">Words from this lesson</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {lesson.glossaryTerms.map((t) => {
                const id = glossaryId(t);
                return (
                  <li key={t}>
                    <button
                      type="button"
                      onClick={() => id && glossary.open(id)}
                      className="inline-flex min-h-11 items-center rounded-full bg-raised px-4 text-ink transition-colors duration-300 hover:bg-ink hover:text-panel"
                    >
                      {t}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-sm text-ink-muted">
              For the formal wording, see the{" "}
              <a href="https://glossary.istqb.org/" target="_blank" rel="noreferrer" className="underline hover:text-ink">
                official ISTQB® Glossary
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              .
            </p>
          </Panel>
        )}
        <div className="flex flex-wrap gap-3">
          <LinkButton to={`challenge/${lesson.id}`} className="grow animate-glow sm:grow-0">
            Face the challenge
          </LinkButton>
          <Button variant="secondary" onClick={() => setStep(n)} data-sound="page">
            Back
          </Button>
        </div>
      </>
    );

  const unit = lesson.units[step - 1]!;
  const kind = KIND_LABEL[unit.kind];
  return (
    <>
      <Eyebrow className="mb-3">{lesson.questName}</Eyebrow>
      <div className="mb-6 flex items-center gap-3">
        <ProgressBar value={step} max={n} label="Lesson progress" />
        <span className="shrink-0 text-sm text-ink-muted">
          {step} / {n}
        </span>
      </div>

      {player && <Companion key={`companion-${unit.id}`} avatar={player.avatar} pose="read" />}
      <Panel as="article" className="animate-rise" key={unit.id}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone={kind.tone}>{kind.label}</Badge>
          {unit.sourceRefs.length > 0 && (
            <span className="text-xs text-ink-muted">
              Source: {pkg.syllabus.shortName} syllabus {unit.sourceRefs.map((r) => `§${r.section}`).join(", ")}
            </span>
          )}
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="mb-5 text-3xl leading-tight text-ink sm:text-4xl">
          {unit.title}
        </h1>
        <Blocks blocks={unit.body} />
        <div className="mt-8 border-t border-line pt-3">
          <FlagButton target={{ kind: "lesson-unit", id: `${lesson.id}/${unit.id}`, revision: lesson.verification.revision }} />
        </div>
      </Panel>

      <div className="mt-6 flex flex-wrap justify-between gap-3">
        <Button variant="secondary" onClick={() => setStep((s) => s - 1)} data-sound="page">
          Back
        </Button>
        <Button onClick={() => setStep((s) => s + 1)} data-sound={step === n ? "book-close" : "page"}>{step === n ? "Finish the lesson" : "Continue"}</Button>
      </div>
    </>
  );
}

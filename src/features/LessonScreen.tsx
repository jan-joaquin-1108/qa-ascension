import { useEffect, useRef, useState } from "react";
import { FlagButton } from "../components/FlagButton.tsx";
import { Badge, Blocks, Button, LinkButton, PageTitle, Panel, ProgressBar } from "../components/ui.tsx";
import { findLesson } from "../content/load.ts";
import type { ContentKind } from "../schemas/content.ts";

const KIND_LABEL: Record<ContentKind, { label: string; tone: "gold" | "emerald" | "muted" | "ember" }> = {
  "syllabus-concept": { label: "Syllabus concept", tone: "gold" },
  "original-explanation": { label: "Explanation", tone: "muted" },
  "original-example": { label: "Original example", tone: "emerald" },
  supplementary: { label: "Beyond the syllabus", tone: "ember" },
};

const STATUS_LABEL = {
  draft: "Draft, not yet checked",
  "source-checked": "Checked against the syllabus · awaiting human review",
  "human-reviewed": "Human-reviewed",
  "needs-revision": "Needs revision",
} as const;

export function LessonScreen({ lessonId }: { lessonId: string }) {
  const found = findLesson(lessonId);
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
  const unit = lesson.units[step]!;
  const last = step === lesson.units.length - 1;
  const los = pkg.syllabus.learningObjectives.filter((lo) => lesson.learningObjectives.includes(lo.id));
  const kind = KIND_LABEL[unit.kind];

  return (
    <>
      <PageTitle eyebrow={`Quest · ${pkg.syllabus.shortName} §${lesson.section}`} title={lesson.questName}>
        {lesson.title}
      </PageTitle>

      {step === 0 && (
        <Panel className="mb-5">
          <h2 className="text-lg text-gold-300">Learning objectives</h2>
          <ul className="mt-2 space-y-1">
            {los.map((lo) => (
              <li key={lo.id} className="flex gap-2">
                <span className="shrink-0 font-mono text-sm text-mist-400">
                  {lo.id} ({lo.kLevel})
                </span>
                <span>{lo.text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-mist-400">{STATUS_LABEL[lesson.verification.status]}</p>
          <p className="mt-3 text-sm text-mist-300">
            Already know this?{" "}
            <a className="text-gold-300 underline underline-offset-4" href={`#/challenge/${lesson.id}`}>
              Skip straight to the challenge
            </a>
            .
          </p>
        </Panel>
      )}

      <div className="mb-3 flex items-center gap-3">
        <ProgressBar value={step + 1} max={lesson.units.length} label="Lesson progress" />
        <span className="shrink-0 text-sm text-mist-400">
          {step + 1} / {lesson.units.length}
        </span>
      </div>

      <Panel as="article" className="animate-rise" key={unit.id}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone={kind.tone}>{kind.label}</Badge>
          {unit.sourceRefs.length > 0 && (
            <span className="text-xs text-mist-400">
              Source: {pkg.syllabus.shortName} syllabus {unit.sourceRefs.map((r) => `§${r.section}`).join(", ")}
            </span>
          )}
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="mb-4 text-2xl text-mist-200">
          {unit.title}
        </h2>
        <Blocks blocks={unit.body} />
        <div className="mt-6 border-t border-night-600 pt-3">
          <FlagButton target={{ kind: "lesson-unit", id: `${lesson.id}/${unit.id}`, revision: lesson.verification.revision }} />
        </div>
      </Panel>

      <div className="mt-5 flex flex-wrap justify-between gap-3">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          Back
        </Button>
        {last ? (
          <LinkButton to={`challenge/${lesson.id}`} className="animate-glow">
            Face the challenge
          </LinkButton>
        ) : (
          <Button onClick={() => setStep((s) => s + 1)}>Continue</Button>
        )}
      </div>

      {last && lesson.glossaryTerms.length > 0 && (
        <Panel className="mt-6">
          <h2 className="text-lg text-gold-300">Look up in the ISTQB® Glossary</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {lesson.glossaryTerms.map((t) => (
              <li key={t}>
                <a
                  href={`https://glossary.istqb.org/en_US/search?term=${encodeURIComponent(t)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center rounded-full bg-night-700 px-3 text-sm text-mist-200 ring-1 ring-night-600 hover:ring-gold-400"
                >
                  {t}
                  <span className="sr-only"> (opens the official glossary in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}

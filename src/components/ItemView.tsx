// Renders the answer controls for any assessment format, and the feedback after submission.
import { useId, useMemo, type Ref } from "react";
import { scrambledOrder, shuffle, type Evaluation, type Response } from "../learning/evaluate.ts";
import type { AssessmentItem } from "../schemas/content.ts";
import { Avatar } from "./Avatar.tsx";
import type { Avatar as AvatarData } from "../schemas/save.ts";
import { Callout, RichText, Select, TextInput } from "./ui.tsx";

export function emptyResponse(item: AssessmentItem, random: () => number = Math.random): Response {
  switch (item.format) {
    case "single-choice":
      return { format: "single-choice", choice: null };
    case "multiple-select":
      return { format: "multiple-select", choices: [] };
    case "true-false":
      return { format: "true-false", value: null };
    case "matching":
      return { format: "matching", pairs: {} };
    case "ordering":
      return { format: "ordering", order: scrambledOrder(item.correct, random) };
    case "numeric":
      return { format: "numeric", value: null };
  }
}

interface Props {
  item: AssessmentItem;
  response: Response;
  onChange(r: Response): void;
  evaluation: Evaluation | null; // set once submitted: controls lock and show marks
  random?: () => number;
}

const optionBase =
  "flex min-h-14 w-full cursor-pointer items-start gap-3 rounded-lg border-2 bg-inset px-4 py-4 text-left text-lg transition-colors duration-300 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink";

function optionTone(selected: boolean, mark: "correct" | "wrong" | "missed" | null) {
  if (mark === "correct") return "border-success bg-success/8";
  if (mark === "wrong") return "border-danger bg-danger/8";
  if (mark === "missed") return "border-success border-dashed";
  return selected ? "border-ink bg-panel" : "border-line hover:border-ink-muted";
}

function MarkLabel({ mark }: { mark: "correct" | "wrong" | "missed" | null }) {
  if (!mark) return null;
  const text = { correct: "Correct answer", wrong: "Your answer: incorrect", missed: "Correct answer you missed" }[mark];
  const tone = mark === "wrong" ? "text-danger" : "text-success";
  return <span className={`mt-1 block text-xs font-semibold uppercase tracking-wide ${tone}`}>{text}</span>;
}

export function ItemView({ item, response, onChange, evaluation, random = Math.random }: Props) {
  const name = useId();
  const locked = evaluation != null;
  const shuffledOptions = useMemo(
    () => ("options" in item ? shuffle(item.options, random) : []),
    // Shuffle once per item, not on every render.
    [item.id],
  );

  switch (item.format) {
    case "single-choice": {
      const r = response as Extract<Response, { format: "single-choice" }>;
      return (
        <fieldset className="space-y-3">
          <legend className="sr-only">Choose one answer</legend>
          {shuffledOptions.map((o) => {
            const selected = r.choice === o.id;
            const mark = !locked ? null : o.id === item.correct ? "correct" : selected ? "wrong" : null;
            return (
              <label key={o.id} className={`${optionBase} ${optionTone(selected, mark)}`}>
                <input type="radio" name={name} className="mt-1 size-5 shrink-0 accent-ink" checked={selected} disabled={locked} onChange={() => onChange({ format: "single-choice", choice: o.id })} />
                <span>
                  {o.text}
                  <MarkLabel mark={mark} />
                </span>
              </label>
            );
          })}
        </fieldset>
      );
    }
    case "multiple-select": {
      const r = response as Extract<Response, { format: "multiple-select" }>;
      const limit = item.correct.length;
      return (
        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm text-ink-muted">
            Select {limit} answers ({r.choices.length}/{limit} selected)
          </legend>
          {shuffledOptions.map((o) => {
            const selected = r.choices.includes(o.id);
            const isCorrect = item.correct.includes(o.id);
            const mark = !locked ? null : isCorrect ? (selected ? "correct" : "missed") : selected ? "wrong" : null;
            const full = !selected && r.choices.length >= limit;
            return (
              <label key={o.id} className={`${optionBase} ${optionTone(selected, mark)} ${full && !locked ? "opacity-60" : ""}`}>
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0 accent-ink"
                  checked={selected}
                  disabled={locked || full}
                  onChange={() =>
                    onChange({ format: "multiple-select", choices: selected ? r.choices.filter((c) => c !== o.id) : [...r.choices, o.id] })
                  }
                />
                <span>
                  {o.text}
                  <MarkLabel mark={mark} />
                </span>
              </label>
            );
          })}
        </fieldset>
      );
    }
    case "true-false": {
      const r = response as Extract<Response, { format: "true-false" }>;
      return (
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="sr-only">True or false</legend>
          {[true, false].map((v) => {
            const selected = r.value === v;
            const mark = !locked ? null : v === item.correct ? "correct" : selected ? "wrong" : null;
            return (
              <label key={String(v)} className={`${optionBase} justify-center ${optionTone(selected, mark)}`}>
                <input type="radio" name={name} className="mt-1 size-5 shrink-0 accent-ink" checked={selected} disabled={locked} onChange={() => onChange({ format: "true-false", value: v })} />
                <span className="font-semibold">
                  {v ? "True" : "False"}
                  <MarkLabel mark={mark} />
                </span>
              </label>
            );
          })}
        </fieldset>
      );
    }
    case "matching": {
      const r = response as Extract<Response, { format: "matching" }>;
      return (
        <div className="space-y-3">
          {item.prompts.map((p) => {
            const chosen = r.pairs[p.id] ?? "";
            const mark = !locked ? null : chosen === item.correct[p.id] ? "correct" : "wrong";
            const correctText = item.choices.find((c) => c.id === item.correct[p.id])?.text;
            return (
              <div key={p.id} className={`rounded-xl border px-4 py-3 ${optionTone(chosen !== "", mark)}`}>
                <label htmlFor={`${name}-${p.id}`} className="block">
                  {p.text}
                </label>
                <Select
                  id={`${name}-${p.id}`}
                  className="mt-2"
                  value={chosen}
                  disabled={locked}
                  onChange={(e) => onChange({ format: "matching", pairs: { ...r.pairs, [p.id]: e.target.value } })}
                >
                  <option value="">Choose…</option>
                  {item.choices.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.text}
                    </option>
                  ))}
                </Select>
                {mark === "wrong" && <span className="mt-1 block text-sm text-success">Correct match: {correctText}</span>}
                <MarkLabel mark={mark === "correct" ? "correct" : null} />
              </div>
            );
          })}
        </div>
      );
    }
    case "ordering": {
      const r = response as Extract<Response, { format: "ordering" }>;
      const text = (id: string) => item.items.find((x) => x.id === id)?.text ?? id;
      const move = (from: number, to: number) => {
        const order = [...r.order];
        const [moved] = order.splice(from, 1);
        order.splice(to, 0, moved!);
        onChange({ format: "ordering", order });
      };
      return (
        <div>
          <p className="mb-2 text-sm text-ink-muted">Use the arrow buttons to reorder, first step at the top.</p>
          <ol className="space-y-2">
            {r.order.map((id, i) => {
              const mark = !locked ? null : item.correct[i] === id ? "correct" : "wrong";
              return (
                <li key={id} className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${optionTone(false, mark)}`}>
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-raised font-semibold text-ink">
                    {i + 1}
                  </span>
                  <span className="flex-1">
                    {text(id)}
                    {mark === "wrong" && <span className="block text-sm text-success">Belongs at position {item.correct.indexOf(id) + 1}</span>}
                  </span>
                  {!locked && (
                    <span className="flex gap-1">
                      <button type="button" className="grid size-11 place-items-center rounded-lg bg-raised hover:bg-line disabled:opacity-30" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move "${text(id)}" up`}>
                        ↑
                      </button>
                      <button type="button" className="grid size-11 place-items-center rounded-lg bg-raised hover:bg-line disabled:opacity-30" disabled={i === r.order.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move "${text(id)}" down`}>
                        ↓
                      </button>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      );
    }
    case "numeric": {
      const r = response as Extract<Response, { format: "numeric" }>;
      return (
        <div>
          <label htmlFor={`${name}-num`} className="mb-2 block text-sm text-ink-muted">
            Your answer{item.unit ? ` (${item.unit})` : ""}
          </label>
          <TextInput
            size="lg"
            id={`${name}-num`}
            type="number"
            inputMode="decimal"
            step="any"
            className="w-48"
            value={r.value ?? ""}
            disabled={locked}
            onChange={(e) => onChange({ format: "numeric", value: e.target.value === "" ? null : Number(e.target.value) })}
          />
          {locked && !evaluation?.correct && <p className="mt-2 text-success">Correct answer: {item.correct}{item.unit ? ` ${item.unit}` : ""}</p>}
        </div>
      );
    }
  }
}

/** Explanation shown after submitting: why the answer is right, and why chosen options are wrong. */
export function Feedback({ item, evaluation, response, sourceLabel, headingRef, avatar }: { item: AssessmentItem; evaluation: Evaluation; response: Response; sourceLabel: string; headingRef?: Ref<HTMLHeadingElement>; avatar?: AvatarData }) {
  const chosenWrong =
    "distractorExplanations" in item
      ? (response.format === "single-choice" ? [response.choice] : response.format === "multiple-select" ? response.choices : [])
          .filter((id): id is string => !!id && !!item.distractorExplanations[id])
      : [];
  const optionText = (id: string) => ("options" in item ? item.options.find((o) => o.id === id)?.text : id);
  return (
    <Callout role="status" tone={evaluation.correct ? "success" : "warning"} className="mt-5 animate-rise p-5">
      <div className="flex items-end justify-between gap-3">
        <h3 ref={headingRef} tabIndex={-1} className={`text-xl ${evaluation.correct ? "text-success" : "text-danger"}`}>
          {evaluation.correct ? "Correct!" : "Not quite. Here is why."}
        </h3>
        {avatar && <Avatar avatar={avatar} pose={evaluation.correct ? "cheer" : "think"} peek="peek" className="-mb-1 -mt-4 h-24" />}
      </div>
      <p className="mt-2 text-ink">
        <RichText text={item.explanation} />
      </p>
      {chosenWrong.length > 0 && "distractorExplanations" in item && (
        <ul className="mt-3 space-y-2">
          {chosenWrong.map((id) => (
            <li key={id} className="rounded-lg bg-inset/70 px-3 py-2 text-sm">
              <span className="font-semibold text-danger">“{optionText(id)}”</span>: {item.distractorExplanations[id]}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-ink-muted">
        {item.learningObjectives.join(", ")} · {item.kLevel} · Source: {sourceLabel} {item.sourceRefs.map((s) => `§${s.section}`).join(", ")}
      </p>
    </Callout>
  );
}

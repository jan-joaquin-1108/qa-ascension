// Renders the answer controls for any assessment format, and the feedback after submission.
import { useId, useMemo, type Ref } from "react";
import { scrambledOrder, shuffle, type Evaluation, type Response } from "../learning/evaluate.ts";
import type { AssessmentItem } from "../schemas/content.ts";
import { RichText } from "./ui.tsx";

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
  "flex min-h-12 w-full cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-300";

function optionTone(selected: boolean, mark: "correct" | "wrong" | "missed" | null) {
  if (mark === "correct") return "border-emerald-glow bg-emerald-glow/10";
  if (mark === "wrong") return "border-ember bg-ember/10";
  if (mark === "missed") return "border-emerald-glow/70 border-dashed bg-emerald-glow/5";
  return selected ? "border-gold-400 bg-gold-400/10" : "border-night-600 bg-night-900/60 hover:border-mist-400";
}

function MarkLabel({ mark }: { mark: "correct" | "wrong" | "missed" | null }) {
  if (!mark) return null;
  const text = { correct: "Correct answer", wrong: "Your answer: incorrect", missed: "Correct answer you missed" }[mark];
  const tone = mark === "wrong" ? "text-ember" : "text-emerald-glow";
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
                <input type="radio" name={name} className="mt-1 size-5 shrink-0 accent-gold-400" checked={selected} disabled={locked} onChange={() => onChange({ format: "single-choice", choice: o.id })} />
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
          <legend className="mb-1 text-sm text-mist-400">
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
                  className="mt-1 size-5 shrink-0 accent-gold-400"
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
                <input type="radio" name={name} className="mt-1 size-5 shrink-0 accent-gold-400" checked={selected} disabled={locked} onChange={() => onChange({ format: "true-false", value: v })} />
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
                <select
                  id={`${name}-${p.id}`}
                  className="mt-2 min-h-11 w-full rounded-lg border border-night-600 bg-night-950 px-3 text-mist-200"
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
                </select>
                {mark === "wrong" && <span className="mt-1 block text-sm text-emerald-glow">Correct match: {correctText}</span>}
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
          <p className="mb-2 text-sm text-mist-400">Use the arrow buttons to reorder, first step at the top.</p>
          <ol className="space-y-2">
            {r.order.map((id, i) => {
              const mark = !locked ? null : item.correct[i] === id ? "correct" : "wrong";
              return (
                <li key={id} className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${optionTone(false, mark)}`}>
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-night-700 font-semibold text-gold-300">
                    {i + 1}
                  </span>
                  <span className="flex-1">
                    {text(id)}
                    {mark === "wrong" && <span className="block text-sm text-emerald-glow">Belongs at position {item.correct.indexOf(id) + 1}</span>}
                  </span>
                  {!locked && (
                    <span className="flex gap-1">
                      <button type="button" className="grid size-11 place-items-center rounded-lg bg-night-700 hover:bg-night-600 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move "${text(id)}" up`}>
                        ↑
                      </button>
                      <button type="button" className="grid size-11 place-items-center rounded-lg bg-night-700 hover:bg-night-600 disabled:opacity-30" disabled={i === r.order.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move "${text(id)}" down`}>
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
          <label htmlFor={`${name}-num`} className="mb-2 block text-sm text-mist-400">
            Your answer{item.unit ? ` (${item.unit})` : ""}
          </label>
          <input
            id={`${name}-num`}
            type="number"
            inputMode="decimal"
            step="any"
            className="min-h-12 w-48 rounded-xl border border-night-600 bg-night-950 px-4 text-lg text-mist-200"
            value={r.value ?? ""}
            disabled={locked}
            onChange={(e) => onChange({ format: "numeric", value: e.target.value === "" ? null : Number(e.target.value) })}
          />
          {locked && !evaluation?.correct && <p className="mt-2 text-emerald-glow">Correct answer: {item.correct}{item.unit ? ` ${item.unit}` : ""}</p>}
        </div>
      );
    }
  }
}

/** Explanation shown after submitting: why the answer is right, and why chosen options are wrong. */
export function Feedback({ item, evaluation, response, sourceLabel, headingRef }: { item: AssessmentItem; evaluation: Evaluation; response: Response; sourceLabel: string; headingRef?: Ref<HTMLHeadingElement> }) {
  const chosenWrong =
    "distractorExplanations" in item
      ? (response.format === "single-choice" ? [response.choice] : response.format === "multiple-select" ? response.choices : [])
          .filter((id): id is string => !!id && !!item.distractorExplanations[id])
      : [];
  const optionText = (id: string) => ("options" in item ? item.options.find((o) => o.id === id)?.text : id);
  return (
    <div role="status" className={`mt-5 animate-rise rounded-2xl border p-5 ${evaluation.correct ? "border-emerald-glow/50 bg-emerald-glow/5" : "border-ember/50 bg-ember/5"}`}>
      <h3 ref={headingRef} tabIndex={-1} className={`text-xl ${evaluation.correct ? "text-emerald-glow" : "text-ember"}`}>
        {evaluation.correct ? "Correct!" : "Not quite. Here is why."}
      </h3>
      <p className="mt-2 text-mist-200">
        <RichText text={item.explanation} />
      </p>
      {chosenWrong.length > 0 && "distractorExplanations" in item && (
        <ul className="mt-3 space-y-2">
          {chosenWrong.map((id) => (
            <li key={id} className="rounded-lg bg-night-900/70 px-3 py-2 text-sm">
              <span className="font-semibold text-ember">“{optionText(id)}”</span>: {item.distractorExplanations[id]}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-mist-400">
        {item.learningObjectives.join(", ")} · {item.kLevel} · Source: {sourceLabel} {item.sourceRefs.map((s) => `§${s.section}`).join(", ")}
      </p>
    </div>
  );
}

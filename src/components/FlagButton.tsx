// Lets the player report questionable content. Flags are stored locally, included in save
// exports, and listed in Settings so corrections can be made in the content files.
import { useState } from "react";
import { useGame } from "../app/store.tsx";
import type { ContentFlag } from "../schemas/save.ts";
import { Button } from "./ui.tsx";

const REASONS: { value: ContentFlag["reason"]; label: string }[] = [
  { value: "wrong-answer", label: "The answer looks wrong" },
  { value: "unclear", label: "Unclear or ambiguous" },
  { value: "outdated", label: "Doesn't match the syllabus" },
  { value: "typo", label: "Typo or formatting" },
  { value: "other", label: "Something else" },
];

export function FlagButton({ target }: { target: ContentFlag["target"] }) {
  const { flags, flagContent } = useGame();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ContentFlag["reason"]>("unclear");
  const [note, setNote] = useState("");
  const already = flags.some((f) => !f.resolved && f.target.id === target.id && f.target.revision === target.revision);

  if (already) return <p className="text-xs text-mist-400">Reported. Thank you, this will be reviewed.</p>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-11 text-sm text-mist-400 underline decoration-dotted underline-offset-4 hover:text-gold-300">
        Report a problem with this content
      </button>
    );
  return (
    <form
      className="mt-2 space-y-3 rounded-xl border border-night-600 bg-night-900/70 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        await flagContent({ target, reason, note: note.trim() });
        setOpen(false);
      }}
    >
      <label className="block text-sm">
        <span className="mb-1 block font-semibold">What's wrong?</span>
        <select value={reason} onChange={(e) => setReason(e.target.value as ContentFlag["reason"])} className="min-h-11 w-full rounded-lg border border-night-600 bg-night-950 px-3">
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-semibold">Details (optional)</span>
        <textarea value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} rows={3} className="w-full rounded-lg border border-night-600 bg-night-950 p-3" />
      </label>
      <div className="flex gap-2">
        <Button type="submit">Send report</Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

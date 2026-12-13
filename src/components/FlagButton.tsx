// Lets the player report questionable content. Flags are stored locally, included in save
// exports, and listed in Settings so corrections can be made in the content files.
import { useState } from "react";
import { useGame } from "../app/store.tsx";
import type { ContentFlag } from "../schemas/save.ts";
import { Button, Drawer, Field, Select, TextArea } from "./ui.tsx";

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

  return (
    <>
      {already ? (
        <p className="text-xs text-ink-muted">Reported. Thank you, this will be reviewed.</p>
      ) : (
        <button type="button" onClick={() => setOpen(true)} data-sound="none" className="min-h-11 text-sm text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink">
          Report a problem with this content
        </button>
      )}
      <Drawer open={open} onClose={() => setOpen(false)} title="Report a problem">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setOpen(false);
            await flagContent({ target, reason, note: note.trim() });
          }}
        >
          <p className="text-ink-soft">Reports stay on this device and are listed in Settings, so the content can be corrected.</p>
          <Field label="What's wrong?">
            <Select value={reason} onChange={(e) => setReason(e.target.value as ContentFlag["reason"])}>
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Details (optional)">
            <TextArea value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} rows={4} />
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button type="submit">Send report</Button>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Drawer>
    </>
  );
}

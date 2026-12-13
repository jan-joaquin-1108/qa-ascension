import { Badge } from "../components/ui.tsx";
import type { MasteryLevel } from "../learning/mastery.ts";

export const MASTERY_LABEL: Record<MasteryLevel, string> = {
  "not-started": "Not started",
  learning: "Learning",
  proficient: "Proficient",
  mastered: "Mastered",
};

export function MasteryBadge({ id, level }: { id: string; level: MasteryLevel }) {
  const tone = level === "mastered" ? "reward" : level === "proficient" ? "success" : level === "learning" ? "info" : "muted";
  return (
    <Badge tone={tone}>
      {id}: {MASTERY_LABEL[level]}
    </Badge>
  );
}

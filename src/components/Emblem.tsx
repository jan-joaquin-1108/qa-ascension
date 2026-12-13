// Icons and avatars from Kenney (CC0, www.kenney.nl), imported by scripts/import-kenney-art.mjs.
import { KENNEY_ICONS, type KenneyIcon } from "./kenney-icons.ts";
import type { AvatarId } from "../schemas/save.ts";

/** A Kenney icon drawn in the current text colour; shading paths are drawn slightly translucent. */
export function GameIcon({ name, className = "size-6", title }: { name: KenneyIcon; className?: string; title?: string }) {
  const icon = KENNEY_ICONS[name];
  return (
    <svg viewBox={icon.viewBox} className={`${className} shrink-0 fill-current`} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {icon.paths.map((p, i) => (
        <path key={i} d={p.d} opacity={p.shade ? 0.55 : 1} />
      ))}
    </svg>
  );
}

// Crest and cosmetic ids (stored in saves) mapped to their icons.
const EMBLEM_ICONS: Record<string, KenneyIcon> = {
  "crest-shield": "shield",
  "crest-sword": "sword",
  "crest-bow": "bow",
  "crest-tower": "structure_tower",
  "lantern-of-purpose": "fire",
  "clear-sight-circlet": "crown_a",
};

export function Emblem({ id, className = "size-6", title }: { id: string; className?: string; title?: string }) {
  return <GameIcon name={EMBLEM_ICONS[id] ?? "shield"} className={className} title={title} />;
}

export type Pose = "idle" | "cheer0" | "think";

/** A player character. Decorative unless `alt` is given. */
export function Avatar({ id, pose = "idle", className = "h-32", alt = "" }: { id: AvatarId; pose?: Pose; className?: string; alt?: string }) {
  return <img src={`${import.meta.env.BASE_URL}art/characters/${id}-${pose}.png`} alt={alt} width={192} height={256} className={`w-auto select-none ${className}`} draggable={false} />;
}

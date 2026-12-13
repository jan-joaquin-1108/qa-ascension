import type { ReactElement } from "react";

// Crest and cosmetic emblems as inline SVG, so they look the same on every device
// (emoji depend on the system font and are missing on some Linux setups).
const PATHS: Record<string, ReactElement> = {
  "crest-shield": <path d="M12 2.5 4.5 5.5v6c0 4.6 3.1 8.4 7.5 10 4.4-1.6 7.5-5.4 7.5-10v-6L12 2.5Zm0 4 3 1.2v3.8c0 2.4-1.2 4.4-3 5.4-1.8-1-3-3-3-5.4V7.7l3-1.2Z" />,
  "crest-owl": (
    <path d="M6 3.5 8.5 6a8 8 0 0 1 7 0L18 3.5V11c0 5-2.7 9.5-6 9.5S6 16 6 11V3.5Zm3.5 5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm5 0a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM12 13.2l-1.2 1.8h2.4L12 13.2Zm-2.5-3.2a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm5 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z" fillRule="evenodd" />
  ),
  "crest-key": (
    <path d="M8 3a5 5 0 0 1 4.6 7H21v3h-2v3h-3v-3h-3.4A5 5 0 1 1 8 3Zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" fillRule="evenodd" />
  ),
  "crest-compass": (
    <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Zm4 3.5-2.6 5.4L8 16l2.6-5.4L16 8Zm-4 2.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" fillRule="evenodd" />
  ),
  "lantern-of-purpose": (
    <path d="M10 2h4v2h2v2l1.5 2v9L16 19v1h-2v2h-4v-2H8v-1l-1.5-2V8L8 6V4h2V2Zm2 7c-1.5 1.8-2 3-2 4a2 2 0 0 0 4 0c0-1-.5-2.2-2-4Z" fillRule="evenodd" />
  ),
  "clear-sight-circlet": (
    <path d="M3 9.5 7 12l5-6.5 5 6.5 4-2.5-2 8.5H5L3 9.5Zm9 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM5 19h14v2H5v-2Z" fillRule="evenodd" />
  ),
};

export function Emblem({ id, className = "size-6", title }: { id: string; className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} fill-current`} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {PATHS[id] ?? PATHS["crest-shield"]}
    </svg>
  );
}

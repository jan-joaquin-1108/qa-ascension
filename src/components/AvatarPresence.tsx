// The player's avatar appears at most once per screen. Every full avatar (and the avatar picker)
// reports itself here; while one is on the screen, the header badge shows the crest instead.
import { createContext, useContext, useLayoutEffect } from "react";

export const AvatarPresence = createContext<((delta: 1 | -1) => void) | null>(null);

/** Call in any component that shows the player's avatar outside the header badge. */
export function useAvatarOnScreen(active = true) {
  const report = useContext(AvatarPresence);
  useLayoutEffect(() => {
    if (!report || !active) return;
    report(1);
    return () => report(-1);
  }, [report, active]);
}

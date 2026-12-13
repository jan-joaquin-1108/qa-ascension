// Reduced motion: the player's Settings choice (html[data-motion]) wins; otherwise the OS setting.
export function motionReduced(): boolean {
  const pref = document.documentElement.dataset.motion;
  if (pref === "reduce") return true;
  if (pref === "on") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

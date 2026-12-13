// Interface sounds across the whole app, from one listener instead of code in every screen.
// Every button and link plays "tap". An element (or an ancestor) can choose another sound with
// data-sound="back" etc., or none with data-sound="none" (when the action plays its own sound,
// such as checking an answer). Ticking an option plays "select"; changing a setting, "switch".
// "page" picks one of the page-flip sounds at random.
import { isSound, play, vary, type Sound } from "./sound.ts";

function named(el: Element): Sound | "none" | null {
  const name = el.closest("[data-sound]")?.getAttribute("data-sound");
  if (!name) return null;
  if (name === "none") return "none";
  if (name === "page") return `page-${1 + Math.floor(Math.random() * 3)}` as Sound;
  return isSound(name) ? name : null;
}

export function soundFor(target: Element, kind: "click" | "change"): Sound | null {
  if (kind === "click") {
    const control = target.closest("button, a[href], summary");
    if (!control) return null;
    // Inside the report panel, the panel's own open and close sounds are enough.
    if (control.closest("dialog")) return null;
    const n = named(control);
    return n === "none" ? null : (n ?? "tap");
  }
  const field = target.closest("input, select");
  if (!field) return null;
  const n = named(field);
  if (n === "none") return null;
  if (n) return n;
  if (field instanceof HTMLInputElement && (field.type === "radio" || field.type === "checkbox")) return "select";
  // Drop-downs in a question (matching) are answers; elsewhere they are settings.
  if (field instanceof HTMLSelectElement) return field.closest("article") ? "select" : "switch";
  return null;
}

export function installUiSounds() {
  document.addEventListener("click", (e) => {
    const s = e.target instanceof Element ? soundFor(e.target, "click") : null;
    if (s) play(s, { rate: s === "tap" ? vary(0.05) : 1 });
  });
  document.addEventListener("change", (e) => {
    const s = e.target instanceof Element ? soundFor(e.target, "change") : null;
    if (s) play(s);
  });
}

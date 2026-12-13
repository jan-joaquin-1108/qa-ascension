// Short sound effects (Kenney, CC0; imported by scripts/import-kenney-art.mjs) through Web Audio.
// On by default; the player can turn them off (Settings, saved on this device). On iPhone and iPad
// they follow the ringer switch and mix with music instead of stopping it. Everything still works
// without sound: no information is given by sound alone.

export type Sound =
  | "select"
  | "correct"
  | "wrong"
  | "complete"
  | "levelup"
  | "toy-grab"
  | "toy-poke"
  | "toy-squeeze"
  | "toy-throw"
  | "toy-bump"
  | "toy-dizzy"
  | "toy-out"
  | "toy-in";

const ALL: Sound[] = ["select", "correct", "wrong", "complete", "levelup", "toy-grab", "toy-poke", "toy-squeeze", "toy-throw", "toy-bump", "toy-dizzy", "toy-out", "toy-in"];
// Loudness of each, 0–1: interface ticks quiet, rewards fuller.
const VOLUME: Record<Sound, number> = {
  select: 0.35,
  correct: 0.5,
  wrong: 0.4,
  complete: 0.55,
  levelup: 0.6,
  "toy-grab": 0.5,
  "toy-poke": 0.5,
  "toy-squeeze": 0.45,
  "toy-throw": 0.35,
  "toy-bump": 0.5,
  "toy-dizzy": 0.35,
  "toy-out": 0.35,
  "toy-in": 0.4,
};

const KEY = "qa-ascension-sound";

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Storage blocked (private browsing): the choice lasts until the page closes.
  }
  if (on) unlock();
}

let ctx: AudioContext | null = null;
const buffers = new Map<Sound, Promise<AudioBuffer | null>>();

function context(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null;
  if (!ctx) {
    // Safari 16.4+: respect the ringer switch and let music keep playing.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
    ctx = new AudioContext();
  }
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  return ctx;
}

function load(c: AudioContext, name: Sound) {
  let p = buffers.get(name);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}sound/${name}.wav`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((b) => c.decodeAudioData(b))
      .catch(() => null);
    buffers.set(name, p);
  }
  return p;
}

/** Browsers only start audio from a tap or key press: start it on the first one, and load the sounds. */
function unlock() {
  const c = soundOn() ? context() : null;
  if (c) for (const s of ALL) void load(c, s);
}

export function unlockOnFirstGesture() {
  const once = () => {
    window.removeEventListener("pointerdown", once, true);
    window.removeEventListener("keydown", once, true);
    unlock();
  };
  window.addEventListener("pointerdown", once, true);
  window.addEventListener("keydown", once, true);
}

/** Play a sound. `rate` shifts the pitch (1 = as recorded); `volume` scales its usual loudness. */
export function play(name: Sound, { rate = 1, volume = 1 }: { rate?: number; volume?: number } = {}) {
  if (!soundOn()) return;
  const c = context();
  if (!c) return;
  void load(c, name).then((buffer) => {
    if (!buffer) return;
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = c.createGain();
    gain.gain.value = Math.max(0, Math.min(1, VOLUME[name] * volume));
    source.connect(gain).connect(c.destination);
    source.start();
  });
}

/** A little random pitch, so repeated toy sounds don't sound mechanical. */
export const vary = (spread = 0.15) => 1 + (Math.random() * 2 - 1) * spread;

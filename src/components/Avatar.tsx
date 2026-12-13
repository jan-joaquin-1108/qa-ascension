// The player's character: a body shape with a face (eyes, brows, mouth) and floating hands, layered from Kenney
// "Shape Characters" parts (CC0, www.kenney.nl) imported by scripts/import-kenney-art.mjs.
import { useEffect, useRef } from "react";
import { motionReduced } from "../app/motion.ts";
import { AvatarColor, AvatarFace, AvatarShape, type Avatar as AvatarData } from "../schemas/save.ts";
import { useAvatarOnScreen } from "./AvatarPresence.tsx";
import { useToy } from "./toy-context.ts";
import { ChoiceTile } from "./ui.tsx";

export const COLOR_NAMES: Record<AvatarColor, string> = { blue: "Blue", green: "Green", yellow: "Yellow", pink: "Pink", purple: "Purple", red: "Red" };
export const SHAPE_NAMES: Record<AvatarShape, string> = { squircle: "Rounded square", circle: "Circle", square: "Square", rhombus: "Diamond" };
export const FACE_NAMES: Record<AvatarFace, string> = { a: "Smiling", c: "Cheerful", f: "Determined", d: "Sly", h: "Relaxed", l: "Blissful" };

/** idle: hands resting at its sides. hello: one thumb up (main menu). read: points down at the lesson text
 *  below it. ready: fists up, determined (a question waiting for an answer). thumbs: a thumbs up
 *  (a right answer). think: worried brows, a hand to its forehead (a wrong answer). photo: peace signs at its
 *  cheeks (profile). cheer: a rock sign and a fist (quest complete). victory: both hands in rock
 *  signs (level up or a new achievement). */
export type Pose = "idle" | "hello" | "read" | "ready" | "thumbs" | "think" | "photo" | "cheer" | "victory";

const art = (file: string) => `${import.meta.env.BASE_URL}art/avatar/${file}.png`;

// Faces are built from separate Kenney parts, so the eyes can look around, blink and react.
type Eye = "open" | "closed-up" | "closed-down" | "half-top" | "half-top-wing";
type Face = { eye: Eye; mouth: "happy" | "sad" | "smirk" | "angry"; brow?: { part: "a" | "b"; tilt: number; lift?: number } };
const FACES: Record<AvatarFace, Face> = {
  a: { eye: "open", mouth: "happy" },
  c: { eye: "half-top-wing", mouth: "happy" },
  f: { eye: "open", mouth: "smirk", brow: { part: "b", tilt: 14 } },
  d: { eye: "half-top", mouth: "smirk", brow: { part: "a", tilt: -6 } },
  h: { eye: "half-top", mouth: "happy" },
  l: { eye: "closed-up", mouth: "happy", brow: { part: "a", tilt: 0, lift: -4 } },
};
// Reactions replace the chosen face for a moment.
const POSE_FACE: Partial<Record<Pose, Face>> = {
  thumbs: { eye: "closed-up", mouth: "happy", brow: { part: "a", tilt: 0, lift: -6 } },
  cheer: { eye: "closed-up", mouth: "happy", brow: { part: "a", tilt: 0, lift: -6 } },
  photo: { eye: "closed-up", mouth: "happy", brow: { part: "a", tilt: 0, lift: -6 } },
  ready: { eye: "open", mouth: "smirk", brow: { part: "b", tilt: 14 } },
  victory: { eye: "closed-up", mouth: "happy", brow: { part: "a", tilt: 0, lift: -6 } },
  think: { eye: "open", mouth: "sad", brow: { part: "b", tilt: -14 } },
};
const BLINKS: Eye[] = ["open", "half-top", "half-top-wing"];

/** Faces while being played with as a squish toy (src/components/Toy.tsx). */
export type Expression = "squeeze" | "poke" | "fly" | "bump" | "dizzy";
const EXPRESSIONS: Record<Expression, Face> = {
  squeeze: { eye: "closed-down", mouth: "angry", brow: { part: "b", tilt: 14 } },
  poke: { eye: "closed-up", mouth: "happy" },
  fly: { eye: "open", mouth: "happy", brow: { part: "a", tilt: 0, lift: -8 } },
  bump: { eye: "closed-down", mouth: "sad" },
  dizzy: { eye: "open", mouth: "sad" },
};

// Part sizes in the pack (px), drawn at 0.8 scale.
const PART: Record<string, [number, number]> = {
  "eye-open": [40, 40], "eye-closed-up": [46, 22], "eye-closed-down": [46, 22], "eye-half-top": [40, 20], "eye-half-top-wing": [50, 20],
  "eyebrow-a": [40, 10], "eyebrow-b": [40, 14], "mouth-happy": [40, 14], "mouth-sad": [40, 14], "mouth-smirk": [28, 14], "mouth-angry": [80, 20],
};
const S = 0.8;
const EYE_DX = 27;
const EYE_Y = 104;

/** One face part centred on (cx, cy), optionally mirrored and rotated about its centre. */
function Part({ name, cx, cy, mirror = false, rotate = 0, className }: { name: string; cx: number; cy: number; mirror?: boolean; rotate?: number; className?: string }) {
  const [w, h] = PART[name]!.map((n) => n * S) as [number, number];
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotate}) scale(${mirror ? -1 : 1} 1)`} className={className}>
      <image href={art(name)} x={-w / 2} y={-h / 2} width={w} height={h} />
    </g>
  );
}

function FaceParts({ face }: { face: Face }) {
  const eyes = (eye: string, className?: string) => (
    <g className={className}>
      <Part name={`eye-${eye}`} cx={140 - EYE_DX} cy={EYE_Y} mirror />
      <Part name={`eye-${eye}`} cx={140 + EYE_DX} cy={EYE_Y} />
    </g>
  );
  const { brow } = face;
  return (
    <>
      {/* Eyes and brows move together when the avatar looks around; each part wobbles a little. */}
      <g className="av-look">
        <g data-wobble="">
          {eyes(face.eye, BLINKS.includes(face.eye) ? "av-eyes-open" : undefined)}
          {BLINKS.includes(face.eye) && eyes("closed-down", "av-eyes-shut")}
        </g>
        {brow && (
          <g data-wobble="">
            <Part name={`eyebrow-${brow.part}`} cx={140 - EYE_DX} cy={EYE_Y - 24 + (brow.lift ?? 0)} rotate={brow.tilt} />
            <Part name={`eyebrow-${brow.part}`} cx={140 + EYE_DX} cy={EYE_Y - 24 + (brow.lift ?? 0)} rotate={-brow.tilt} mirror />
          </g>
        )}
      </g>
      <g className="av-look-mouth">
        <g data-wobble="">
          <Part name={`mouth-${face.mouth}`} cx={140} cy={132} />
        </g>
      </g>
    </>
  );
}

// Layout in a 280 × 200 box: the 160 px body sits at (60, 36); hands float either side.
//
// Which hand where, after the pack's own sample art. Each hand is drawn from one side only:
//   palm side: rock, thumb        back of the hand: open, point, closed, peace
//   A palm-side hand flipped reads as the back of a hand too, so rock and thumb may face either
//   way; the back-of-hand ones only ever show the back.
// - A hand at rest hangs at its side, knuckles down: closed, flipped upside down ("rest").
// - Palm-side hands may be raised beside the face, as a hand raised toward you shows its palm.
// - Open shows its back, so it is never a wave or a shrug: only a hand to its own forehead, or
//   flailing while flung as a toy (in motion, any side may show).
// - Back-of-hand hands are angled the way a real hand shows its back: peace signs at the cheeks,
//   tilted in toward the face (never a straight upright V); fists at shoulder height (fired up)
//   or low at its sides (squeezed); point aimed at something beside or below it.
// - Two different gestures may pair up (thumb with open, rock with a fist), as in the sample.
const HAND_SIZE = { open: [68, 76], closed: [70, 68], point: [68, 72], thumb: [64, 76], peace: [56, 80], rock: [72, 76] } as const;
type Hand = keyof typeof HAND_SIZE;
// "rest" is the closed hand flipped upside down: a relaxed hand hanging at its side, knuckles down.
// [hand, x, y, turned degrees clockwise about its centre, flipped side to side]
type HandPlace = [Hand | "rest", number, number, number?, boolean?];
const POSES: Record<Pose, { left: HandPlace; right: HandPlace }> = {
  idle: { left: ["rest", 4, 132], right: ["rest", 206, 132] },
  hello: { left: ["rest", 4, 132], right: ["thumb", 222, 30, -15] },
  // Flipped so its thumb side faces in toward the body.
  read: { left: ["rest", 4, 132], right: ["point", 228, 118, 150, true] },
  // Flipped so the thumbs are on the outer sides.
  ready: { left: ["closed", 0, 56, 0, true], right: ["closed", 210, 56, 0, true] },
  thumbs: { left: ["thumb", -6, 30, -15], right: ["thumb", 222, 30, -15] },
  think: { left: ["rest", 4, 132], right: ["open", 168, 6, -40] },
  // Flipped so the thumbs are on the outer sides, fingers tilted in toward the body. (The tilt is
  // applied inside the mirror, so the same value leans both hands inward.)
  photo: { left: ["peace", 12, 58, 42, true], right: ["peace", 212, 58, 42, true] },
  cheer: { left: ["rock", 0, 8], right: ["closed", 210, 30, 0, true] },
  victory: { left: ["rock", 0, 8], right: ["rock", 210, 8] },
};
// Played with as a toy: squeezed, fists clench in tight; flung, poked or dizzy, it flails open hands.
// Squeezed fists are flipped (thumbs on the outer sides) and tilted, knuckles leaning in toward the body.
const SQUEEZED: { left: HandPlace; right: HandPlace } = { left: ["closed", 14, 120, 20, true], right: ["closed", 196, 120, 20, true] };
const FLAILING: { left: HandPlace; right: HandPlace } = { left: ["open", 0, 122], right: ["open", 212, 122] };

function HandImage({ color, hand, x, y, turn = 0, mirror }: { color: AvatarColor; hand: Hand | "rest"; x: number; y: number; turn?: number; mirror?: boolean }) {
  const rest = hand === "rest";
  const file = rest ? "closed" : hand;
  const [w, h] = HAND_SIZE[file];
  const flip = rest ? `translate(0 ${h}) scale(1 -1)` : turn ? `rotate(${turn} ${w / 2} ${h / 2})` : undefined;
  const img = <image href={art(`${color}-hand-${file}`)} width={w} height={h} transform={flip} />;
  // The pack draws right hands; the left one is mirrored.
  return <g transform={mirror ? `translate(${x + w} ${y}) scale(-1 1)` : `translate(${x} ${y})`}>{img}</g>;
}

/** How a full avatar appears: `still`, `peek` (pops up once when it comes into view) or `loop`
 *  (pops up, then ducks down and pops back now and then). Peeking avatars also lean toward the
 *  pointer, or look around on touch screens. All of it is off when motion is reduced. */
export type Peek = "still" | "peek" | "loop";

const UP_MS = 4200;
const DOWN_MS = 1400;
const WOBBLE_MS = 90; // how often each face part picks a new wobble target; it glides there every frame
// Where the avatar glances on touch screens, which have no pointer to follow: [x, y], -1 … 1.
const LOOKS: [number, number][] = [[0, -0.4], [-0.8, -0.1], [0.6, -0.8], [-0.3, 0.4], [0.9, -0.2], [0, -0.4]];

function usePeek(ref: React.RefObject<SVGSVGElement | null>, mode: Peek) {
  useEffect(() => {
    const el = ref.current;
    if (!el || mode === "still") return;
    // No animation: show it in place (reduced motion, or a browser without IntersectionObserver).
    if (motionReduced() || typeof IntersectionObserver === "undefined") {
      el.classList.add("is-up");
      return;
    }
    let duckTimer = 0;
    let lookTimer = 0;
    let blinkTimer = 0;
    let frame = 0;
    let target = 0; // -1 (left) … 1 (right)
    let targetY = 0; // -1 (up) … 1 (down)
    let current = 0;
    let currentY = 0;
    let shake = 0; // grows with pointer speed; makes the face parts wobble
    let lastStep = -1e9;
    const wobblers = [...el.querySelectorAll<SVGGElement>("[data-wobble]")].map((node) => ({ node, x: 0, y: 0, tx: 0, ty: 0 }));
    const blink = () => {
      blinkTimer = window.setTimeout(() => {
        if (el.classList.contains("is-up")) {
          el.classList.add("is-blinking");
          window.setTimeout(() => el.classList.remove("is-blinking"), 140);
        }
        blink();
      }, 2500 + Math.random() * 3500);
    };
    blink();
    const duck = (down: boolean) => {
      el.classList.toggle("is-ducked", down);
      duckTimer = window.setTimeout(() => duck(!down), down ? DOWN_MS : UP_MS);
    };
    const tick = (t: number) => {
      frame = 0;
      current += (target - current) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      shake *= 0.9;
      // Leaning and looking move smoothly, every frame.
      el.style.setProperty("--tilt-x", `${(current * 3).toFixed(2)}%`);
      el.style.setProperty("--tilt-r", `${(current * 8).toFixed(2)}deg`);
      el.style.setProperty("--look-x", current.toFixed(3));
      el.style.setProperty("--look-y", currentY.toFixed(3));
      const pick = t - lastStep >= WOBBLE_MS;
      if (pick) lastStep = t;
      let settling = 0;
      for (const w of wobblers) {
        if (pick) {
          w.tx = (Math.random() - 0.5) * 2.4 * shake;
          w.ty = (Math.random() - 0.5) * 2.4 * shake;
        }
        w.x += (w.tx - w.x) * 0.25;
        w.y += (w.ty - w.y) * 0.25;
        settling += Math.abs(w.x) + Math.abs(w.y);
        w.node.setAttribute("transform", `translate(${w.x.toFixed(2)} ${w.y.toFixed(2)})`);
      }
      if (Math.abs(target - current) + Math.abs(targetY - currentY) + shake + settling > 0.01) frame = requestAnimationFrame(tick);
    };
    const nudge = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        const seen = !!entry?.isIntersecting;
        el.classList.toggle("is-up", seen);
        el.classList.remove("is-ducked");
        clearTimeout(duckTimer);
        if (seen && mode === "loop") duckTimer = window.setTimeout(() => duck(true), UP_MS);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let lastX = 0;
    let lastY = 0;
    const onPointer = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      target = Math.max(-1, Math.min(1, (e.clientX - (box.left + box.width / 2)) / (window.innerWidth * 0.35)));
      targetY = Math.max(-1, Math.min(1, (e.clientY - (box.top + box.height / 2)) / (window.innerHeight * 0.5)));
      shake = Math.min(1, shake + Math.hypot(e.clientX - lastX, e.clientY - lastY) / 400);
      lastX = e.clientX;
      lastY = e.clientY;
      nudge();
    };
    let look = 0;
    if (fine) window.addEventListener("pointermove", onPointer, { passive: true });
    else
      lookTimer = window.setInterval(() => {
        if (!el.classList.contains("is-up")) return;
        [target, targetY] = LOOKS[look++ % LOOKS.length]!;
        shake = 0.6;
        nudge();
      }, 1600);
    return () => {
      io.disconnect();
      clearTimeout(duckTimer);
      clearInterval(lookTimer);
      clearTimeout(blinkTimer);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [ref, mode]);
}

/** A player character. Decorative unless `title` is given. With `hands={false}` only the head is
 *  drawn. With `toy` (the default for full avatars) it can be pulled out and played with as a
 *  squish toy (src/components/Toy.tsx); it hides while it is out and pops back in after. */
export function Avatar({ avatar, pose = "idle", hands = true, peek = "still", className = "h-32", title, toy = hands, expression }: { avatar: AvatarData; pose?: Pose; hands?: boolean; peek?: Peek; className?: string; title?: string; toy?: boolean; expression?: Expression }) {
  const ref = useRef<SVGSVGElement>(null);
  useAvatarOnScreen(hands);
  const toyApi = useToy();
  const playable = toy && !!toyApi;
  const returned = toyApi?.returned ?? 0;
  useEffect(() => {
    const el = ref.current;
    if (!el || !playable || Date.now() - returned > 1000 || motionReduced()) return;
    el.classList.remove("toy-return");
    void el.getBoundingClientRect();
    el.classList.add("toy-return");
  }, [playable, returned]);
  const animated = hands && peek !== "still";
  usePeek(ref, animated ? peek : "still");
  const p = expression === "squeeze" ? SQUEEZED : expression ? FLAILING : POSES[pose];
  const face = (expression && EXPRESSIONS[expression]) || (hands && POSE_FACE[pose]) || FACES[avatar.face];
  return (
    <svg
      ref={ref}
      // The full figure gets room on the sides and top for leaning toward the pointer; the bottom
      // edge stays tight, because the head hides below it before it peeks.
      viewBox={hands ? "-40 -24 360 224" : "60 36 160 160"}
      className={`w-auto shrink-0 select-none ${hands ? "aspect-[45/28]" : "aspect-square"} ${animated ? "peek" : ""} ${playable ? "cursor-grab touch-none" : ""} ${className}`}
      style={playable && toyApi.out ? { visibility: "hidden" } : undefined}
      onPointerDown={playable ? (e) => toyApi.grab(e, e.currentTarget) : undefined}
      onAnimationEnd={(e) => e.currentTarget.classList.remove("toy-return", "toy-poke")}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g className="av-tilt">
        <g className="av-head">
          <image href={art(`${avatar.color}-${avatar.shape}`)} x={60} y={36} width={160} height={160} />
          <FaceParts face={face} />
        </g>
        {hands && (
          <g className="av-hands">
            {/* Each hand lags a little behind on its own while the avatar is thrown (src/components/Toy.tsx). */}
            <g className="av-hand-l">
              <HandImage color={avatar.color} hand={p.left[0]} x={p.left[1]} y={p.left[2]} turn={p.left[3]} mirror={!p.left[4]} />
            </g>
            <g className="av-hand-r">
              <HandImage color={avatar.color} hand={p.right[0]} x={p.right[1]} y={p.right[2]} turn={p.right[3]} mirror={p.right[4]} />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
}

/** Colour, shape and face choosers; each option previews the result. */
export function AvatarPicker({ value, onChange, name = "avatar" }: { value: AvatarData; onChange: (a: AvatarData) => void; name?: string }) {
  useAvatarOnScreen();
  const group = (legend: string, cols: string, children: React.ReactNode) => (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className={`grid gap-2 ${cols}`}>{children}</div>
    </fieldset>
  );
  return (
    <div className="space-y-4">
      {group(
        "Colour",
        "grid-cols-3 sm:grid-cols-6",
        AvatarColor.options.map((color) => (
          <ChoiceTile key={color} name={`${name}-color`} value={color} checked={value.color === color} onChange={() => onChange({ ...value, color })} className="p-1.5">
            <Avatar avatar={{ ...value, color }} hands={false} className="h-11" />
            <span className="sr-only">{COLOR_NAMES[color]}</span>
          </ChoiceTile>
        )),
      )}
      {group(
        "Shape",
        "grid-cols-4",
        AvatarShape.options.map((shape) => (
          <ChoiceTile key={shape} name={`${name}-shape`} value={shape} checked={value.shape === shape} onChange={() => onChange({ ...value, shape })} className="p-1.5">
            <Avatar avatar={{ ...value, shape }} hands={false} className="h-11" />
            <span className="sr-only">{SHAPE_NAMES[shape]}</span>
          </ChoiceTile>
        )),
      )}
      {group(
        "Face",
        "grid-cols-3 sm:grid-cols-6",
        AvatarFace.options.map((face) => (
          <ChoiceTile key={face} name={`${name}-face`} value={face} checked={value.face === face} onChange={() => onChange({ ...value, face })} className="p-1.5">
            <Avatar avatar={{ ...value, face }} hands={false} className="h-11" />
            <span className="sr-only">{FACE_NAMES[face]}</span>
          </ChoiceTile>
        )),
      )}
    </div>
  );
}

/** The avatar peeking over the top edge of the panel that follows it: it rises from the panel's
 *  edge, centred on phones and at the right on wider screens. Give it a new `key` to make it pop
 *  up again (each lesson part, each answer). */
export function Companion({ avatar, pose = "idle" }: { avatar: AvatarData; pose?: Pose }) {
  return (
    <div className="flex justify-center sm:justify-end sm:pr-6">
      <Avatar avatar={avatar} pose={pose} peek="peek" className="-mb-px h-24 sm:h-28" />
    </div>
  );
}

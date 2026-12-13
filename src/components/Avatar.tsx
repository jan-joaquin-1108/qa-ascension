// The player's character: a body shape with a face and floating hands, layered from Kenney
// "Shape Characters" parts (CC0, www.kenney.nl) imported by scripts/import-kenney-art.mjs.
import { useEffect, useRef } from "react";
import { motionReduced } from "../app/motion.ts";
import { AvatarColor, AvatarFace, AvatarShape, type Avatar as AvatarData } from "../schemas/save.ts";
import { ChoiceTile } from "./ui.tsx";

export const COLOR_NAMES: Record<AvatarColor, string> = { blue: "Blue", green: "Green", yellow: "Yellow", pink: "Pink", purple: "Purple", red: "Red" };
export const SHAPE_NAMES: Record<AvatarShape, string> = { squircle: "Rounded square", circle: "Circle", square: "Square", rhombus: "Diamond" };
export const FACE_NAMES: Record<AvatarFace, string> = { a: "Smiling", c: "Cheerful", f: "Determined", d: "Sly", h: "Relaxed", l: "Blissful" };

/** idle: hands at rest. cheer: hands up, blissful face. think: puzzled face, a hand pointing up at it. */
export type Pose = "idle" | "cheer" | "think";

const art = (file: string) => `${import.meta.env.BASE_URL}art/avatar/${file}.png`;

// Layout in a 280 × 200 box: the 160 px body sits at (60, 36); hands float either side.
const FACE_SIZE: Record<string, [number, number]> = { a: [100, 58], c: [118, 60], d: [106, 66], f: [110, 66], h: [110, 72], i: [118, 84], l: [106, 74] };
const HAND_SIZE = { open: [68, 76], peace: [56, 80], point: [68, 72] } as const;
type Hand = keyof typeof HAND_SIZE;
const POSES: Record<Pose, { face?: string; left: [Hand, number, number]; right: [Hand, number, number] }> = {
  idle: { left: ["open", 0, 122], right: ["open", 212, 122] },
  cheer: { face: "l", left: ["peace", 4, 8], right: ["peace", 220, 8] },
  think: { face: "i", left: ["point", 14, 120], right: ["open", 212, 126] },
};

function HandImage({ color, hand, x, y, mirror }: { color: AvatarColor; hand: Hand; x: number; y: number; mirror?: boolean }) {
  const [w, h] = HAND_SIZE[hand];
  const img = <image href={art(`${color}-hand-${hand}`)} width={w} height={h} />;
  // The pack draws right hands; the left one is mirrored.
  return <g transform={mirror ? `translate(${x + w} ${y}) scale(-1 1)` : `translate(${x} ${y})`}>{img}</g>;
}

/** How a full avatar appears: `still`, `peek` (pops up once when it comes into view) or `loop`
 *  (pops up, then ducks down and pops back now and then). Peeking avatars also lean toward the
 *  pointer, or look around on touch screens. All of it is off when motion is reduced. */
export type Peek = "still" | "peek" | "loop";

const UP_MS = 4200;
const DOWN_MS = 1400;
const STEP_MS = 80; // tilt updates in small steps, for a hand-animated feel
const LOOKS: [number, number][] = [[0, 0], [-0.8, 0], [0.6, 0], [-0.3, 0], [0.9, 0], [0, 0]];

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
    let frame = 0;
    let target = 0; // -1 (left) … 1 (right)
    let current = 0;
    let lastStep = -1e9;
    const duck = (down: boolean) => {
      el.classList.toggle("is-ducked", down);
      duckTimer = window.setTimeout(() => duck(!down), down ? DOWN_MS : UP_MS);
    };
    const tick = (t: number) => {
      frame = 0;
      current += (target - current) * 0.12;
      if (t - lastStep >= STEP_MS) {
        lastStep = t;
        el.style.setProperty("--tilt-x", `${(current * 3).toFixed(1)}%`);
        el.style.setProperty("--tilt-r", `${(current * 8).toFixed(1)}deg`);
      }
      if (Math.abs(target - current) > 0.01) frame = requestAnimationFrame(tick);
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
    const onPointer = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      target = Math.max(-1, Math.min(1, (e.clientX - (box.left + box.width / 2)) / (window.innerWidth * 0.35)));
      nudge();
    };
    let look = 0;
    if (fine) window.addEventListener("pointermove", onPointer, { passive: true });
    else
      lookTimer = window.setInterval(() => {
        if (!el.classList.contains("is-up")) return;
        target = LOOKS[look++ % LOOKS.length]![0];
        nudge();
      }, 1600);
    return () => {
      io.disconnect();
      clearTimeout(duckTimer);
      clearInterval(lookTimer);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [ref, mode]);
}

/** A player character. Decorative unless `title` is given. With `hands={false}` only the head is drawn. */
export function Avatar({ avatar, pose = "idle", hands = true, peek = "still", className = "h-32", title }: { avatar: AvatarData; pose?: Pose; hands?: boolean; peek?: Peek; className?: string; title?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const animated = hands && peek !== "still";
  usePeek(ref, animated ? peek : "still");
  const p = POSES[pose];
  const face = (hands && p.face) || avatar.face;
  const [fw, fh] = FACE_SIZE[face]!;
  return (
    <svg
      ref={ref}
      viewBox={hands ? "0 0 280 200" : "60 36 160 160"}
      className={`w-auto shrink-0 select-none ${hands ? "aspect-[7/5]" : "aspect-square"} ${animated ? "peek" : ""} ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g className="av-tilt">
        <g className="av-head">
          <image href={art(`${avatar.color}-${avatar.shape}`)} x={60} y={36} width={160} height={160} />
          <image href={art(`face-${face}`)} x={140 - fw / 2} y={110 - fh / 2} width={fw} height={fh} />
        </g>
        {hands && (
          <g className="av-hands">
            <HandImage color={avatar.color} hand={p.left[0]} x={p.left[1]} y={p.left[2]} mirror />
            <HandImage color={avatar.color} hand={p.right[0]} x={p.right[1]} y={p.right[2]} />
          </g>
        )}
      </g>
    </svg>
  );
}

/** Colour, shape and face choosers; each option previews the result. */
export function AvatarPicker({ value, onChange, name = "avatar" }: { value: AvatarData; onChange: (a: AvatarData) => void; name?: string }) {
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

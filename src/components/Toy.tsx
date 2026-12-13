// The avatar as a squish toy. Pull it out of its usual place (drag it), then squeeze (press and
// hold), poke (tap; a burst of taps makes it dizzy) or throw it (drag and let go): it bounces off the
// screen edges. Left alone for a few seconds, it pops out where it is and back into its usual
// place on whatever screen is showing then. The page stays usable underneath.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motionReduced } from "../app/motion.ts";
import { body as newBody, isSettled, poke, step, type Bounds } from "../app/toy-physics.ts";
import { play, vary } from "../app/sound.ts";
import type { Avatar as AvatarData } from "../schemas/save.ts";
import { Avatar, type Expression, type Pose } from "./Avatar.tsx";
import { ToyContext, type ToyApi } from "./toy-context.ts";

const H = 150; // the toy's size on screen, px
const W = (H * 45) / 28;
const PULL_PX = 10; // a drag this long pulls the avatar out
const HOLD_MS = 220; // pressing this long without moving squeezes
const IDLE_MS = 4000; // left alone this long, it goes back
const DIZZY_TAPS = 5; // this many taps in two seconds makes it dizzy

const bounds = (): Bounds => ({ width: window.innerWidth, height: window.innerHeight, halfW: W * 0.39, halfH: H * 0.43 });
const buzz = (ms: number) => navigator.vibrate?.(ms); // Android only; iPhone browsers ignore it

type Mode = "drag" | "squeeze" | "free";

export function ToyProvider({ avatar, children }: { avatar: AvatarData | null; children: ReactNode }) {
  const [out, setOut] = useState(false);
  const [returned, setReturned] = useState(0);
  const [expression, setExpression] = useState<Expression | undefined>();
  const [pose, setPose] = useState<Pose>("idle");
  const wrap = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const sim = useRef({
    body: newBody(0, 0),
    mode: "free" as Mode,
    offset: { x: 0, y: 0 },
    samples: [] as { t: number; x: number; y: number }[],
    lastTouch: 0,
    taps: [] as number[],
    exprUntil: 0,
    expr: undefined as Expression | undefined,
    frame: 0,
    lastT: 0,
    leaving: false,
  });

  const showExpression = useCallback((e: Expression | undefined, ms = 0) => {
    const s = sim.current;
    s.expr = e;
    s.exprUntil = ms ? performance.now() + ms : 0;
    setExpression(e);
  }, []);

  const goHome = useCallback(() => {
    const s = sim.current;
    if (s.leaving) return;
    s.leaving = true;
    cancelAnimationFrame(s.frame);
    const done = () => {
      s.leaving = false;
      setOut(false);
      setReturned(Date.now());
      play("toy-in");
    };
    if (motionReduced()) return done();
    play("toy-out");
    figure.current?.classList.add("toy-poof");
    window.setTimeout(done, 300);
  }, []);

  const render = useCallback(() => {
    const b = sim.current.body;
    if (wrap.current) wrap.current.style.transform = `translate(${b.x - W / 2}px, ${b.y - H / 2}px) rotate(${b.rot}deg) scale(${b.sx}, ${b.sy})`;
  }, []);

  const loop = useCallback(
    (t: number) => {
      const s = sim.current;
      const dt = Math.min(0.033, s.lastT ? (t - s.lastT) / 1000 : 1 / 60);
      s.lastT = t;
      const reduced = motionReduced();
      const bx = bounds();
      if (s.mode === "free") {
        const r = step(s.body, dt, bx);
        s.body = r.body;
        if (r.hit > 400) {
          showExpression("bump", 350);
          buzz(12);
          play("toy-bump", { rate: vary(), volume: Math.min(1, r.hit / 2000 + 0.4) });
        }
      } else {
        // Held: springs keep wobbling; the position follows the pointer.
        const { x, y } = s.body;
        s.body = { ...step({ ...s.body, vx: 0, vy: 0 }, dt, bx, s.mode === "squeeze" ? 1 : 0).body, x, y };
      }
      if (reduced && s.mode !== "squeeze") s.body = { ...s.body, sx: 1, sy: 1, rot: 0, vsx: 0, vsy: 0, vrot: 0 };
      const now = performance.now();
      if (s.exprUntil && now > s.exprUntil) showExpression(undefined);
      const flying = s.mode === "free" && Math.hypot(s.body.vx, s.body.vy) > 600;
      setPose(flying ? "cheer" : "idle");
      if (flying && !s.expr) showExpression("fly", 250);
      render();
      if (s.mode === "free" && isSettled(s.body) && now - s.lastTouch > IDLE_MS) return goHome();
      s.frame = requestAnimationFrame(loop);
    },
    [goHome, render, showExpression],
  );

  /** Follow a press: drag, squeeze, or (if it ends quickly in place) a tap. */
  const track = useCallback(
    (e: React.PointerEvent | PointerEvent, onPull: ((ev: PointerEvent) => void) | null, onTap: () => void) => {
      const s = sim.current;
      const start = { x: e.clientX, y: e.clientY };
      let pulled = !onPull; // a press on the toy itself is already "out"
      let moved = false;
      let held = false;
      const hold = onPull
        ? 0
        : window.setTimeout(() => {
            held = true;
            s.mode = "squeeze";
            showExpression("squeeze");
            buzz(20);
            play("toy-squeeze", { rate: vary(0.1) });
          }, HOLD_MS);
      const sample = (ev: PointerEvent) => {
        const t = performance.now();
        s.samples = [...s.samples.filter((p) => t - p.t < 100), { t, x: ev.clientX, y: ev.clientY }];
      };
      const move = (ev: PointerEvent) => {
        if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > PULL_PX) {
          moved = true;
          clearTimeout(hold);
          if (!pulled) {
            pulled = true;
            onPull!(ev);
          }
          if (held) showExpression(undefined);
          s.mode = "drag";
        }
        if (moved) {
          const bx = bounds();
          s.body.x = Math.min(bx.width - bx.halfW, Math.max(bx.halfW, ev.clientX - s.offset.x));
          s.body.y = Math.min(bx.height - bx.halfH, Math.max(bx.halfH, ev.clientY - s.offset.y));
          sample(ev);
        }
        s.lastTouch = performance.now();
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        clearTimeout(hold);
        s.lastTouch = performance.now();
        if (!pulled) return onTap();
        if (held && !moved) {
          showExpression(undefined);
        } else if (moved) {
          const [a, b] = [s.samples[0], s.samples.at(-1)];
          const dt = a && b ? (b.t - a.t) / 1000 : 0;
          const cap = (v: number) => Math.max(-4000, Math.min(4000, v));
          s.body.vx = dt > 0.01 && !motionReduced() ? cap((b!.x - a!.x) / dt) : 0;
          s.body.vy = dt > 0.01 && !motionReduced() ? cap((b!.y - a!.y) / dt) : 0;
          if (Math.hypot(s.body.vx, s.body.vy) > 800) play("toy-throw", { rate: vary(0.1) });
        } else onTap();
        s.mode = "free";
        s.samples = [];
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    },
    [showExpression],
  );

  // A press on an avatar in its usual place: a drag pulls it out; a tap squishes it in place.
  const grab = useCallback<ToyApi["grab"]>(
    (e, from) => {
      if (e.button !== 0 || sim.current.leaving) return;
      e.preventDefault();
      track(
        e,
        (ev) => {
          const s = sim.current;
          const r = from.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const start = r.height / H; // grows (or shrinks) to its play size with a springy pop
          s.body = { ...newBody(cx, cy), sx: start, sy: start };
          s.offset = { x: (ev.clientX - cx) / Math.max(start, 0.3), y: (ev.clientY - cy) / Math.max(start, 0.3) };
          s.offset.x = Math.max(-W / 3, Math.min(W / 3, s.offset.x));
          s.offset.y = Math.max(-H / 3, Math.min(H / 3, s.offset.y));
          s.mode = "drag";
          s.lastT = 0;
          // Pulled from a link (the header badge): don't follow the link when the press ends.
          const stop = (c: Event) => {
            c.preventDefault();
            c.stopPropagation();
          };
          window.addEventListener("click", stop, { capture: true, once: true });
          window.addEventListener("pointerup", () => window.setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 0), { once: true });
          showExpression("fly", 400);
          setOut(true);
          buzz(10);
          play("toy-grab", { rate: vary(0.1) });
        },
        () => {
          play("toy-poke", { rate: vary() });
          from.classList.remove("toy-poke");
          void (from as HTMLElement).getBoundingClientRect();
          from.classList.add("toy-poke");
        },
      );
    },
    [track, showExpression],
  );

  // A press on the toy itself.
  const press = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const s = sim.current;
    s.offset = { x: e.clientX - s.body.x, y: e.clientY - s.body.y };
    track(e, null, () => {
      const now = performance.now();
      s.body = poke(s.body);
      s.taps = [...s.taps.filter((t) => now - t < 2000), now];
      buzz(8);
      play("toy-poke", { rate: vary() + s.taps.length * 0.06 });
      if (s.taps.length >= DIZZY_TAPS) {
        s.taps = [];
        showExpression("dizzy", 2500);
        play("toy-dizzy");
      } else if (s.expr !== "dizzy") showExpression("poke", 400);
    });
  };

  useEffect(() => {
    if (!out) return;
    const s = sim.current;
    s.lastTouch = performance.now();
    render();
    s.frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(s.frame);
  }, [out, loop, render]);

  const api = useMemo(() => ({ out, returned, grab }), [out, returned, grab]);
  return (
    <ToyContext.Provider value={api}>
      {children}
      {out && avatar && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
          <div
            ref={wrap}
            data-toy=""
            onPointerDown={press}
            className="pointer-events-auto absolute left-0 top-0 cursor-grab touch-none select-none active:cursor-grabbing"
            style={{ width: W, height: H }}
          >
            <div ref={figure} className="size-full drop-shadow-[0_12px_14px_rgb(0_0_0/0.18)]">
              <Avatar avatar={avatar} pose={pose} expression={expression} toy={false} className={`h-full ${expression === "dizzy" ? "is-dizzy" : ""}`} />
            </div>
          </div>
        </div>
      )}
    </ToyContext.Provider>
  );
}

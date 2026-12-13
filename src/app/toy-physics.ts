// The avatar as a squish toy: a jelly body that flies, bounces off the screen edges, and squashes
// and wobbles back. Pure (no DOM), so it can be unit-tested. Units: px, seconds.

export type ToyBody = {
  x: number; // centre
  y: number;
  vx: number;
  vy: number;
  sx: number; // squash/stretch scale, 1 = at rest
  sy: number;
  vsx: number;
  vsy: number;
  rot: number; // degrees
  vrot: number;
};

export type Bounds = { width: number; height: number; halfW: number; halfH: number };

export const FRICTION = 2.2; // per second: speed falls to ~10 % in one second
export const BOUNCE = 0.6; // share of speed kept when hitting an edge
const SPRING = 260; // squash spring stiffness
const DAMPING = 9; // squash spring damping: a few wobbles, then still
const ROT_SPRING = 120;
const ROT_DAMPING = 10;

export const body = (x: number, y: number): ToyBody => ({ x, y, vx: 0, vy: 0, sx: 1, sy: 1, vsx: 0, vsy: 0, rot: 0, vrot: 0 });

/** Advance a free (not held) body by dt seconds. `squash` is the held squeeze target (0 = none). */
export function step(b: ToyBody, dt: number, bounds: Bounds, squash = 0): { body: ToyBody; hit: number } {
  const n = { ...b };
  let hit = 0;
  const f = Math.exp(-FRICTION * dt);
  n.vx *= f;
  n.vy *= f;
  n.x += n.vx * dt;
  n.y += n.vy * dt;
  // Edges: bounce back, and squash along the direction of the hit in proportion to its speed.
  const left = bounds.halfW;
  const right = bounds.width - bounds.halfW;
  const top = bounds.halfH;
  const bottom = bounds.height - bounds.halfH;
  if (n.x < left || n.x > right) {
    hit = Math.max(hit, Math.abs(n.vx));
    n.x = n.x < left ? left : right;
    n.vsx -= Math.min(6, Math.abs(n.vx) / 250);
    n.vx = -n.vx * BOUNCE;
  }
  if (n.y < top || n.y > bottom) {
    hit = Math.max(hit, Math.abs(n.vy));
    n.y = n.y < top ? top : bottom;
    n.vsy -= Math.min(6, Math.abs(n.vy) / 250);
    n.vy = -n.vy * BOUNCE;
  }
  // Squash springs: squeezing flattens it (shorter, wider); otherwise it wobbles back to 1.
  const ty = 1 - squash * 0.4;
  const tx = 1 + squash * 0.3;
  n.vsx += ((tx - n.sx) * SPRING - n.vsx * DAMPING) * dt;
  n.vsy += ((ty - n.sy) * SPRING - n.vsy * DAMPING) * dt;
  n.sx += n.vsx * dt;
  n.sy += n.vsy * dt;
  // Leans into the direction it flies, then rights itself.
  const lean = Math.max(-20, Math.min(20, n.vx / 60));
  n.vrot += ((lean - n.rot) * ROT_SPRING - n.vrot * ROT_DAMPING) * dt;
  n.rot += n.vrot * dt;
  return { body: n, hit };
}

/** Still enough to count as "left alone". */
export function isSettled(b: ToyBody): boolean {
  return Math.hypot(b.vx, b.vy) < 8 && Math.abs(b.sx - 1) < 0.01 && Math.abs(b.sy - 1) < 0.01 && Math.abs(b.rot) < 0.5;
}

/** A poke: a quick dent that wobbles out. */
export function poke(b: ToyBody): ToyBody {
  return { ...b, vsy: b.vsy - 4, vsx: b.vsx + 2 };
}

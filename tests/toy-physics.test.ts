import { describe, expect, it } from "vitest";
import { body, isSettled, poke, step, type Bounds, type ToyBody } from "../src/app/toy-physics.ts";

const bounds: Bounds = { width: 400, height: 800, halfW: 100, halfH: 60 };
const run = (b: ToyBody, seconds: number, squash = 0) => {
  let hits = 0;
  for (let t = 0; t < seconds; t += 1 / 60) {
    const r = step(b, 1 / 60, bounds, squash);
    b = r.body;
    if (r.hit) hits++;
  }
  return { b, hits };
};

describe("toy physics", () => {
  it("a thrown toy slows down and comes to rest", () => {
    const { b } = run({ ...body(200, 400), vx: 300, vy: -200 }, 4);
    expect(isSettled(b)).toBe(true);
  });

  it("never leaves the screen and bounces off the edges", () => {
    const { b, hits } = run({ ...body(200, 400), vx: 3000, vy: 2500 }, 3);
    expect(hits).toBeGreaterThan(0);
    expect(b.x).toBeGreaterThanOrEqual(bounds.halfW);
    expect(b.x).toBeLessThanOrEqual(bounds.width - bounds.halfW);
    expect(b.y).toBeGreaterThanOrEqual(bounds.halfH);
    expect(b.y).toBeLessThanOrEqual(bounds.height - bounds.halfH);
  });

  it("a hit on a side wall reverses and slows the toy, and squashes it sideways", () => {
    const { body: b, hit } = step({ ...body(295, 400), vx: 1200 }, 1 / 60, bounds);
    expect(hit).toBeGreaterThan(0);
    expect(b.vx).toBeLessThan(0);
    expect(Math.abs(b.vx)).toBeLessThan(1200);
    expect(b.vsx).toBeLessThan(0);
  });

  it("holding squeezes it flat; letting go wobbles back to round", () => {
    const held = run(body(200, 400), 1, 1).b;
    expect(held.sy).toBeLessThan(0.7);
    expect(held.sx).toBeGreaterThan(1.2);
    const released = run(held, 3).b;
    expect(isSettled(released)).toBe(true);
  });

  it("a poke dents it, then it settles", () => {
    const dented = run(poke(body(200, 400)), 0.05).b;
    expect(dented.sy).toBeLessThan(1);
    expect(isSettled(run(dented, 3).b)).toBe(true);
  });
});

describe("toy physics while held", () => {
  it("with open bounds, a fast move near an edge is not a wall hit", () => {
    const open = { width: Infinity, height: Infinity, halfW: -Infinity, halfH: -Infinity };
    const r = step({ ...body(299, 400), vx: 3000 }, 1 / 60, open);
    expect(r.hit).toBe(0);
    expect(r.body.vsx).toBe(0);
  });
});

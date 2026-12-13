import { describe, expect, it } from "vitest";
import { nextHeaderState, type HeaderState } from "../src/app/header-scroll.ts";

const H = 80;
const shown: HeaderState = { offset: 0, animate: false };

describe("nextHeaderState", () => {
  it("scrolls away with the page, one pixel for each pixel scrolled down", () => {
    const a = nextHeaderState(shown, 30, 30, H);
    expect(a).toEqual({ offset: -30, animate: false });
    expect(nextHeaderState(a, 70, 40, H)).toEqual({ offset: -70, animate: false });
  });

  it("stops once fully out of view", () => {
    expect(nextHeaderState({ offset: -70, animate: false }, 500, 400, H).offset).toBe(-H);
  });

  it("slides back in, animated, on any scroll up", () => {
    expect(nextHeaderState({ offset: -H, animate: false }, 900, -4, H)).toEqual({ offset: 0, animate: true });
  });

  it("stays shown while scrolling up when already shown", () => {
    const pinned = { offset: 0, animate: true };
    expect(nextHeaderState(pinned, 600, -50, H)).toBe(pinned);
  });

  it("scrolls away again from the pinned position when scrolling down", () => {
    expect(nextHeaderState({ offset: 0, animate: true }, 610, 10, H)).toEqual({ offset: -10, animate: false });
  });

  it("sits in place at the top of the page, including iOS overscroll", () => {
    expect(nextHeaderState({ offset: -H, animate: false }, 0, -20, H)).toEqual({ offset: 0, animate: false });
    expect(nextHeaderState({ offset: -40, animate: false }, -15, -15, H)).toEqual({ offset: 0, animate: false });
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A stand-in for Web Audio that records what gets played.
function fakeAudio() {
  const started: { rate: number; gain: number }[] = [];
  class FakeContext {
    state = "running";
    destination = {};
    resume = async () => {};
    decodeAudioData = async () => ({ duration: 0.1 });
    createGain() {
      const g = { gain: { value: 1 }, connect: (d: unknown) => d };
      return g;
    }
    createBufferSource() {
      const src = {
        buffer: null as unknown,
        playbackRate: { value: 1 },
        connect: (g: { gain: { value: number } }) => {
          src.gain = g;
          return g;
        },
        gain: null as null | { gain: { value: number } },
        start: () => started.push({ rate: src.playbackRate.value, gain: src.gain!.gain.value }),
      };
      return src;
    }
  }
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })));
  return started;
}

describe("sound", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("is on by default and the choice is remembered", async () => {
    const { soundOn, setSoundOn } = await import("../src/app/sound.ts");
    expect(soundOn()).toBe(true);
    setSoundOn(false);
    expect(soundOn()).toBe(false);
    expect(localStorage.getItem("qa-ascension-sound")).toBe("off");
  });

  it("plays at the sound's own volume and the requested pitch", async () => {
    const started = fakeAudio();
    const { play } = await import("../src/app/sound.ts");
    play("correct", { rate: 1.2 });
    await vi.waitFor(() => expect(started).toHaveLength(1));
    expect(started[0]!.rate).toBe(1.2);
    expect(started[0]!.gain).toBeCloseTo(0.5);
  });

  it("plays nothing when turned off", async () => {
    const started = fakeAudio();
    const { play, setSoundOn } = await import("../src/app/sound.ts");
    setSoundOn(false);
    play("correct");
    await new Promise((r) => setTimeout(r, 20));
    expect(started).toHaveLength(0);
  });

  it("does nothing (and doesn't throw) where Web Audio is missing", async () => {
    const { play } = await import("../src/app/sound.ts");
    expect(() => play("select")).not.toThrow();
  });
});

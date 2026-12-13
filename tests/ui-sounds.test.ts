import { describe, expect, it } from "vitest";
import { soundFor } from "../src/app/ui-sounds.ts";

const html = (markup: string) => {
  document.body.innerHTML = markup;
  return (sel: string) => document.querySelector(sel)!;
};

describe("interface sounds", () => {
  it("buttons and links tap; text and plain areas are silent", () => {
    const $ = html(`<button id="b"><span id="in">Go</span></button><a id="a" href="#/x">x</a><p id="p">text</p>`);
    expect(soundFor($("#b"), "click")).toBe("tap");
    expect(soundFor($("#in"), "click")).toBe("tap"); // a click on the label inside the button
    expect(soundFor($("#a"), "click")).toBe("tap");
    expect(soundFor($("#p"), "click")).toBeNull();
  });

  it("an element can choose its sound, or none", () => {
    const $ = html(`<a id="back" href="#/" data-sound="back">Back</a><button id="check" data-sound="none">Check</button><button id="next" data-sound="page">Next</button>`);
    expect(soundFor($("#back"), "click")).toBe("back");
    expect(soundFor($("#check"), "click")).toBeNull();
    expect(soundFor($("#next"), "click")).toMatch(/^page-[123]$/);
  });

  it("controls inside the report panel leave the sound to the panel", () => {
    const $ = html(`<dialog open><button id="send">Send</button></dialog>`);
    expect(soundFor($("#send"), "click")).toBeNull();
  });

  it("ticking an option selects; a drop-down is an answer in a question and a setting elsewhere", () => {
    const $ = html(`<article><input id="r" type="radio"><select id="m"></select></article><select id="s"></select><input id="t" type="text">`);
    expect(soundFor($("#r"), "change")).toBe("select");
    expect(soundFor($("#m"), "change")).toBe("select");
    expect(soundFor($("#s"), "change")).toBe("switch");
    expect(soundFor($("#t"), "change")).toBeNull();
  });
});

// The avatar as a squish toy: pull it out, play, and it pops back into its usual place.
import { checkAvatarOnce, createPlayer, resetStorage } from "../support/helpers";

const pointer = (type: string, x: number, y: number, target?: Element) =>
  cy.window().then((win) => {
    const ev = new win.PointerEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true, cancelable: true, pointerType: "mouse", isPrimary: true });
    (target ?? win).dispatchEvent(ev);
  });

/** Press on an element's centre, then drag by (dx, dy) in a few steps and let go. */
function drag(selector: string, dx: number, dy: number) {
  cy.get(selector).then(($el) => {
    const r = $el[0]!.getBoundingClientRect();
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    pointer("pointerdown", x, y, $el[0]);
    for (let i = 1; i <= 4; i++) pointer("pointermove", x + (dx * i) / 4, y + (dy * i) / 4);
    pointer("pointerup", x + dx, y + dy);
  });
}

describe("squish toy", () => {
  beforeEach(() => {
    cy.viewport(393, 852);
    resetStorage("light");
    createPlayer();
    cy.visit("/#/");
    cy.get("main svg.peek.is-up");
  });

  it("pulls out from the menu, stays the only avatar on screen, and pops back in when left alone", () => {
    drag("main svg.peek", 0, 220);
    cy.get("[data-toy]").should("exist");
    cy.get("main svg.peek").should("have.css", "visibility", "hidden");
    checkAvatarOnce("toy out");
    // Left alone: back in its usual place.
    cy.get("[data-toy]", { timeout: 10000 }).should("not.exist");
    cy.get("main svg.peek").should("have.css", "visibility", "visible");
    checkAvatarOnce("toy back");
  });

  it("a burst of taps makes it dizzy; a squeeze flattens it", () => {
    drag("main svg.peek", 0, 220);
    cy.get("[data-toy]").then(($t) => {
      const r = $t[0]!.getBoundingClientRect();
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      for (let i = 0; i < 5; i++) {
        pointer("pointerdown", x, y, $t[0]);
        pointer("pointerup", x, y);
      }
    });
    cy.get("[data-toy] svg").should("have.class", "is-dizzy");
    // Squeeze: press and hold without moving.
    cy.get("[data-toy]").then(($t) => {
      const r = $t[0]!.getBoundingClientRect();
      pointer("pointerdown", r.left + r.width / 2, r.top + r.height / 2, $t[0]);
    });
    cy.wait(700);
    cy.get("[data-toy]").should(($t) => {
      const m = new DOMMatrix(getComputedStyle($t[0]!).transform);
      expect(m.d, "squeezed height").to.be.lessThan(0.8);
    });
    pointer("pointerup", 0, 0);
  });

  it("dragged right, it turns side-on: face to the right edge, both hands round the back (left); it turns back after", () => {
    cy.get("main svg.peek").then(($el) => {
      const r = $el[0]!.getBoundingClientRect();
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      pointer("pointerdown", x, y, $el[0]);
      // Drag to the right, quickly.
      for (let i = 1; i <= 8; i++) {
        pointer("pointermove", x - 120 + i * 30, y + 200);
        cy.wait(16);
      }
    });
    cy.get(".toy-figure").should(($f) => {
      const v = (n: string) => parseFloat(getComputedStyle($f[0]!).getPropertyValue(n));
      expect(v("--hand-l-x"), "left hand stays at the back").to.be.lessThan(0);
      expect(v("--hand-r-x"), "right hand swings round to the back, behind the body").to.be.lessThan(-60);
      expect(v("--face-x"), "face slides to the leading edge").to.be.greaterThan(10);
    });
    // Hold still: everything swings back into place.
    cy.wait(1500);
    cy.get(".toy-figure").should(($f) => {
      const v = (n: string) => Math.abs(parseFloat(getComputedStyle($f[0]!).getPropertyValue(n)));
      expect(v("--hand-l-x")).to.be.lessThan(1);
      expect(v("--face-x")).to.be.lessThan(0.5);
    });
    pointer("pointerup", 0, 0);
  });

  it("flung up-left, it faces left: both hands round the back (right), the near one trailing down; open hands", () => {
    cy.get("main svg.peek").then(($el) => {
      const r = $el[0]!.getBoundingClientRect();
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      pointer("pointerdown", x, y, $el[0]);
      for (let i = 1; i <= 6; i++) {
        pointer("pointermove", x + 60 - i * 30, y + 300 - i * 30);
        cy.wait(16);
      }
      pointer("pointerup", x + 60 - 180, y + 300 - 180);
    });
    cy.get(".toy-figure").should(($f) => {
      const v = (n: string) => parseFloat(getComputedStyle($f[0]!).getPropertyValue(n));
      expect(v("--hand-l-x"), "far (left) hand swings round to the right, behind the body").to.be.greaterThan(60);
      expect(v("--hand-r-x"), "near (right) hand stays at the back").to.be.greaterThan(5);
      expect(v("--hand-r-y"), "near hand trails down").to.be.greaterThan(5);
    });
    cy.get(".toy-figure").should(($f) => expect(parseFloat(getComputedStyle($f[0]!).getPropertyValue("--face-x")), "faces left").to.be.lessThan(-10));
    cy.get("[data-toy] image[href*='-hand-open']").should("have.length", 2);
  });

  it("a thrown toy keeps moving after it is let go, and stays on screen", () => {
    cy.get("main svg.peek").then(($el) => {
      const r = $el[0]!.getBoundingClientRect();
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      pointer("pointerdown", x, y, $el[0]);
      for (let i = 1; i <= 6; i++) {
        pointer("pointermove", x, y + i * 40);
        cy.wait(16);
      }
      pointer("pointerup", x, y + 240);
    });
    cy.get("[data-toy]").then(($t) => {
      const before = $t[0]!.getBoundingClientRect().top;
      cy.wait(150);
      cy.get("[data-toy]").should(($t2) => expect($t2[0]!.getBoundingClientRect().top).not.to.be.closeTo(before, 1));
    });
    cy.wait(1500);
    cy.get("[data-toy]").should(($t) => {
      const r = $t[0]!.getBoundingClientRect();
      expect(r.bottom).to.be.at.most(852 + 30);
      expect(r.top).to.be.at.least(-30);
    });
  });
});

// Glossary terms anywhere: marked once per screen, tapped to open a plain-language sheet,
// never inside controls, and off while a question waits for its answer.
/// <reference types="cypress" />
import { answerItem, quest11Items as items } from "../support/answers";
import { createPlayer, resetStorage } from "../support/helpers";

const LESSON = "ctfl-1.1-what-is-testing";

/** The marked words on the page right now: text, and where to tap. */
function marked(win: Window) {
  const h = (win.CSS as unknown as { highlights: Map<string, Set<Range>> }).highlights.get("glossary-term");
  return [...(h ?? [])].map((r) => {
    const rect = r.getClientRects()[0]!;
    const el = r.startContainer.parentElement!;
    return { text: r.toString(), x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, inControl: !!el.closest("a, button, input, label, select, textarea"), inDialog: !!el.closest("dialog") };
  });
}

describe("glossary", () => {
  beforeEach(() => {
    resetStorage("light");
    createPlayer();
  });

  it("marks each term once on a lesson page, never inside a control, and a tap opens its sheet", () => {
    cy.visit(`/#/lesson/${LESSON}`);
    cy.contains("button", "Begin the lesson").click();
    cy.get("article h1");
    cy.window().should((win) => {
      const m = marked(win);
      expect(m.length, "terms marked").to.be.greaterThan(0);
      expect(m.filter((x) => x.inControl), "marked inside a control").to.have.length(0);
      const names = m.map((x) => x.text.toLowerCase().replace(/[\s-]+/g, " ").replace(/e?s$/, ""));
      expect(new Set(names).size, "each term marked once").to.equal(names.length);
    });
    cy.window().then((win) => {
      const first = marked(win)[0]!;
      // Click the element under the word, at the word's position (as a tap would).
      const el = win.document.elementFromPoint(first.x, first.y)!;
      const r = el.getBoundingClientRect();
      cy.wrap(el).click(first.x - r.left, first.y - r.top);
      cy.get("dialog.drawer.is-open").within(() => {
        cy.contains("In simple terms");
        cy.contains(/From the CTFL v4\.0\.1 syllabus, sections? [\d.]+/);
        cy.contains("not yet reviewed by a person");
      });
    });
    // Inside the sheet, other terms are marked too, but not the one it explains.
    cy.get("dialog.drawer.is-open h2").invoke("text").then((title) => {
      cy.window().should((win) => {
        const inside = marked(win).filter((x) => x.inDialog);
        expect(inside.length, "terms marked in the sheet").to.be.greaterThan(0);
        expect(inside.map((x) => x.text.toLowerCase()), "the sheet's own term").not.to.include(title.toLowerCase());
      });
    });
    cy.get("dialog.drawer.is-open").find('button[aria-label="Close"]').click();
    cy.get("dialog.drawer[open]").should("not.exist");
  });

  it("lists the screen's words in the header for keyboard users", () => {
    cy.visit(`/#/lesson/${LESSON}`);
    cy.contains("button", "Begin the lesson").click();
    cy.get("article h1");
    cy.contains("header button", "Words").click();
    cy.get("dialog.drawer.is-open").contains("h2", "Words on this screen");
    cy.get("dialog.drawer.is-open li button").first().invoke("text").then((name) => {
      cy.get("dialog.drawer.is-open li button").first().click();
      cy.get("dialog.drawer.is-open h2").should("have.text", name);
      cy.get("dialog.drawer.is-open").contains("In simple terms");
    });
  });

  it("is off while a question waits for its answer, and back once it is answered", () => {
    cy.visit(`/#/challenge/${LESSON}`);
    cy.get("article h2").invoke("text").then((stem) => {
      cy.window().its("document.readyState").should("eq", "complete");
      cy.wait(400); // longer than the rescan delay
      cy.window().then((win) => expect(marked(win), "marked before answering").to.have.length(0));
      cy.contains("header button", "Words").should("not.exist");
      answerItem(items.find((i) => stem.includes(i.stem))!, true);
      cy.contains("button", "Check answer").click();
      cy.window().should((win) => expect(marked(win).length, "marked after answering").to.be.greaterThan(0));
    });
  });

  it("has a library with search, reachable from the menu", () => {
    cy.visit("/#/");
    cy.contains("a", "Glossary").click();
    cy.contains("h1", "Glossary");
    cy.get("input[type=search]").type("root");
    cy.get("main li button").should("have.length", 2).first().should("have.text", "Root cause").click();
    cy.get("dialog.drawer.is-open h2").should("have.text", "Root cause");
    cy.get("dialog.drawer.is-open").find('button[aria-label="Close"]').click();
    cy.get("input[type=search]").clear().type("zzz");
    cy.contains("No words match");
  });
});

describe("slide-in panels", () => {
  it("stay on their edge while sliding in: focus goes to the panel, nothing scrolls it", () => {
    resetStorage("light");
    createPlayer();
    cy.visit("/#/glossary");
    cy.contains("button", "Defect").click();
    // Sample the dialog's scroll position through the whole slide-in.
    const seen: number[] = [];
    for (let i = 0; i < 8; i++) {
      cy.get("dialog.drawer[open]").then(($d) => seen.push($d[0]!.scrollTop));
      cy.wait(100);
    }
    cy.wrap(seen).should("deep.equal", [0, 0, 0, 0, 0, 0, 0, 0]);
    cy.focused().should("match", "dialog.drawer");
    // Tab still reaches the close button first.
    cy.focused().then(($d) => {
      const first = $d[0]!.querySelector("button")!;
      expect(first.getAttribute("aria-label")).to.equal("Close");
    });
  });
});

/** Taps the first marked word inside the open panel, as a finger would; yields its text. */
function tapWordInPanel() {
  // Wait until the panel's words are marked (the rescan runs shortly after it changes).
  cy.window().should((win) => expect(marked(win).some((x) => x.inDialog), "a marked word in the panel").to.equal(true));
  // Scroll it to the middle of the panel first, as a reader would.
  cy.window().then((win) => {
    const h = (win.CSS as unknown as { highlights: Map<string, Set<Range>> }).highlights.get("glossary-term")!;
    const r = [...h].find((x) => x.startContainer.parentElement!.closest("dialog"))!;
    r.startContainer.parentElement!.scrollIntoView({ block: "center" });
  });
  return cy.window().then((win) => {
    const w = marked(win).find((x) => x.inDialog);
    const el = win.document.elementFromPoint(w!.x, w!.y)!;
    const r = el.getBoundingClientRect();
    cy.wrap(el).click(w!.x - r.left, w!.y - r.top);
    return cy.wrap(w!.text);
  });
}
const panelTitle = () => cy.get("dialog.drawer.is-open h2");
const backLink = () => cy.get("dialog.drawer.is-open").find("button").filter(':contains("←")');

describe("glossary panel history", () => {
  beforeEach(() => {
    resetStorage("light");
    createPlayer();
  });

  it("goes back through words opened inside the panel, and close forgets them", () => {
    cy.visit("/#/glossary");
    cy.contains("main li button", /^Regression testing$/).click();
    panelTitle().should("have.text", "Regression testing");
    backLink().should("not.exist");
        tapWordInPanel();
    panelTitle().should("not.have.text", "Regression testing");
    backLink().should("contain.text", "Regression testing").and("contain.text", "back");
    panelTitle().invoke("text").then((second) => {
            tapWordInPanel();
      panelTitle().should("not.have.text", second);
      backLink().should("contain.text", second);
      backLink().click();
      panelTitle().should("have.text", second);
      // A new page starts at its top.
      cy.get("dialog.drawer.is-open .drawer-panel").its("0.scrollTop").should("eq", 0);
    });
    backLink().should("contain.text", "Regression testing").click();
    panelTitle().should("have.text", "Regression testing");
    backLink().should("not.exist");
    // Back steps don't close the panel; close does, and the history goes with it.
    cy.get("dialog.drawer.is-open").find('button[aria-label="Close"]').click();
    cy.get("dialog.drawer[open]").should("not.exist");
    cy.contains("main li button", /^Regression testing$/).click();
    panelTitle().should("have.text", "Regression testing");
    backLink().should("not.exist");
  });

  it("returns from a word to the screen's word list", () => {
    cy.visit(`/#/lesson/${LESSON}`);
    cy.contains("button", "Begin the lesson").click();
    cy.get("article h1");
    cy.contains("header button", "Words").click();
    panelTitle().should("have.text", "Words on this screen");
    cy.get("dialog.drawer.is-open li button").first().click();
    panelTitle().should("not.have.text", "Words on this screen");
    backLink().should("contain.text", "Words on this screen").click();
    panelTitle().should("have.text", "Words on this screen");
    cy.get("dialog.drawer.is-open li button").should("have.length.greaterThan", 0);
  });
});

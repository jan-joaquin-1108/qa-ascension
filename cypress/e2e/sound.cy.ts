// Sound effects: every sound is served, answering plays one, and the Settings switch silences them.
import { createPlayer, resetStorage } from "../support/helpers";

const SOUNDS = ["select", "correct", "wrong", "complete", "levelup", "tap", "back", "page-1", "page-2", "page-3", "book-open", "book-close", "open", "close", "switch", "toy-grab", "toy-poke", "toy-squeeze", "toy-throw", "toy-bump", "toy-dizzy", "toy-out", "toy-in"];

/** Count sounds started, by spying on Web Audio in the open page. */
const spyOnAudio = () => cy.window().then((win) => cy.spy(win.AudioBufferSourceNode.prototype, "start").as("start"));

function answerFirstQuestion() {
  cy.get("article input[type=radio]").eq(0).check({ force: true });
  cy.contains("button", "Check answer").click();
  cy.contains(/Correct!|Not quite/);
}

describe("sound effects", () => {
  beforeEach(() => {
    resetStorage("light");
    createPlayer();
  });

  it("serves every sound as audio", () => {
    for (const s of SOUNDS)
      cy.request(`sound/${s}.wav`).then((r) => {
        expect(r.status).to.eq(200);
        expect(r.headers["content-type"]).to.match(/audio/);
      });
  });

  it("plays when choosing and checking an answer", () => {
    // Changing only the part after # keeps the same page, so the spy stays in place.
    spyOnAudio();
    cy.visit("/#/challenge/ctfl-1.1-what-is-testing");
    answerFirstQuestion();
    cy.get("@start").should("have.been.calledTwice"); // select + correct/wrong
  });

  it("plays across the app: links, opening a lesson, turning a page, opening the report panel", () => {
    spyOnAudio();
    cy.visit("/#/campaigns");
    cy.contains("a", "Realm of Foundations").click(); // tap
    cy.get("@start").should("have.callCount", 1);
    cy.visit("/#/lesson/ctfl-1.1-what-is-testing");
    cy.contains("button", "Begin the lesson").click(); // book opening
    cy.get("@start").should("have.callCount", 2);
    cy.contains("button", "Continue").click(); // page turn
    cy.get("@start").should("have.callCount", 3);
    cy.contains("button", "Report a problem").click(); // the panel's own sound, no tap
    cy.get("dialog.drawer.is-open");
    cy.get("@start").should("have.callCount", 4);
  });

  it("stays silent when turned off in Settings", () => {
    cy.visit("/#/settings");
    cy.contains("label", "Sound effects").find("select").select("Off");
    spyOnAudio();
    cy.visit("/#/challenge/ctfl-1.1-what-is-testing");
    answerFirstQuestion();
    cy.wait(300);
    cy.get("@start").should("not.have.been.called");
  });
});

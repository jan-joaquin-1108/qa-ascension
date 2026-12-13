// Critical journeys on the production build: new game, lesson, challenge (right and wrong answers),
// rewards, persistence across reloads, and save export -> reset -> import.
/// <reference types="cypress" />
import { answerItem, quest11Items as items } from "../support/answers";
import { createPlayer, resetStorage } from "../support/helpers";

const LESSON = "ctfl-1.1-what-is-testing";

describe("QA Ascension journey", () => {
  // Runs first: Cypress does not clear IndexedDB between tests.
  it("guards gameplay routes until a profile exists", () => {
    cy.visit(`/#/challenge/${LESSON}`);
    cy.contains("Every journey needs a traveller");
  });

  it("plays the first quest, earns rewards, and keeps progress across reloads and save restore", () => {
    cy.visit("/");
    cy.contains("Begin your journey").click();
    cy.get("#player-name").type("Ada");
    cy.contains("button", "Next").click();
    cy.contains("label", "Green").click();
    cy.contains("label", "Diamond").click();
    cy.contains("label", "Relaxed").click();
    cy.contains("button", "Next").click();
    cy.contains("label", "Tower").click();
    cy.contains("button", "Set out").click();

    cy.contains("h1", "Choose a campaign");
    cy.contains("a", "Realm of Foundations").click();
    // Areas start closed: open Area 1 to reach its quests.
    cy.contains("h2 button", "Area 1").should("have.attr", "aria-expanded", "false").click();
    cy.contains("The Lantern of Purpose").click();

    // Walk the lesson: intro, each part, then the ready screen.
    cy.contains("FL-1.1.1 (K1)");
    cy.contains("button", "Begin the lesson").click();
    cy.get("article h1").then(() => {
      const walk = () =>
        cy.get("body").then(($b) => {
          if ($b.find("a:contains('Face the challenge')").length) return;
          cy.contains("button", /Continue|Finish the lesson/).click();
          walk();
        });
      walk();
    });
    cy.contains("a", "Face the challenge").click();

    // First question wrong on purpose, the rest right; the missed one returns as a second chance.
    let first = true;
    const step = () =>
      cy.get("body").then(($b) => {
        if ($b.find("h1:contains('Quest complete!')").length) return;
        cy.get("article h2").invoke("text").then((stem) => {
          const item = items.find((i) => stem.includes(i.stem))!;
          answerItem(item, first);
          cy.contains("button", "Check answer").click();
          cy.contains(first ? "Not quite. Here is why." : "Correct!");
          first = false;
          cy.contains("button", /Next challenge|Finish quest/).click();
          step();
        });
      });
    step();

    cy.contains("h1", "Quest complete!");
    cy.contains("7 of 8 correct on the first try");
    cy.contains("+125 XP");
    cy.contains("The Journey Begins");
    cy.contains("Level up! You reached level 2.");

    // Persistence: reload and check the profile.
    cy.reload();
    cy.visit("/#/profile");
    cy.contains("Level 2");
    cy.contains("125 XP total");
    cy.contains("a", "Appearance").click();
    cy.contains("label", "Title").find("select").select("Seeker of Purpose");
    cy.contains("Seeker of Purpose");

    // Export, reset, import.
    cy.visit("/#/settings");
    cy.contains("button", "Export save file").click();
    cy.contains("Save file downloaded.");
    cy.contains("label", "Type RESET to confirm").find("input").type("RESET");
    cy.contains("button", "Delete all progress").click();
    cy.contains("Begin your journey");

    cy.visit("/#/settings");
    cy.readFile(`cypress/downloads/qa-ascension-ada-${new Date().toISOString().slice(0, 10)}.json`).then((save) => {
      cy.get("input[type=file]").selectFile({ contents: Cypress.Buffer.from(JSON.stringify(save)), fileName: "save.json" }, { force: true });
    });
    cy.contains("Replace current progress?");
    cy.contains("button", "Replace and import").click();
    cy.contains("Save restored. Welcome back, Ada.");
    cy.visit(`/#/campaign/ctfl`);
    cy.contains("h2 button", "Area 1").should("contain.text", "1 of 6 quests completed");
    cy.contains("Completed · best 7/8");
    // The chosen adventurer and crest survive the export/reset/import round trip.
    cy.visit("/#/profile/appearance");
    cy.get('input[name="avatar-color"][value="green"]').should("be.checked");
    cy.get('input[name="avatar-shape"][value="rhombus"]').should("be.checked");
    cy.get('input[name="avatar-face"][value="h"]').should("be.checked");
    cy.get('image[href$="art/avatar/green-rhombus.png"]').should("exist");
    cy.contains("label", "Crest").find("select").should("have.value", "crest-tower");
  });

});

describe("campaign map areas", () => {
  it("start closed, open and close from their heading, and stay open coming back from a lesson", () => {
    resetStorage("light");
    createPlayer();
    cy.window().then((win) => win.sessionStorage.clear());
    cy.visit("/#/campaign/ctfl");
    cy.get("h2 button[aria-expanded]").should("have.length.greaterThan", 1).each(($b) => expect($b).to.have.attr("aria-expanded", "false"));
    cy.contains("The Lantern of Purpose").should("not.be.visible");
    cy.contains("h2 button", "Area 1").click().should("have.attr", "aria-expanded", "true");
    cy.contains("The Lantern of Purpose").should("be.visible").click();
    cy.contains("Learning objectives");
    cy.go("back");
    cy.contains("h2 button", "Area 1").should("have.attr", "aria-expanded", "true");
    cy.contains("The Lantern of Purpose").should("be.visible");
    cy.contains("h2 button", "Area 1").click().should("have.attr", "aria-expanded", "false");
    cy.contains("The Lantern of Purpose").should("not.be.visible");
  });
});

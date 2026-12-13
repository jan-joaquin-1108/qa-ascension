// Accessibility (axe-core, WCAG 2.2 AA + best practices), sideways overflow and touch-target size,
// on every screen and challenge state, at iPhone 15 portrait/landscape, a small phone, and desktop.
/// <reference types="cypress" />
import questions from "../../content/ctfl/v4.0.1/questions/1.1-what-is-testing.json";
import { auditPage, createPlayer, resetStorage, useViewport, VIEWPORTS, type ViewportName, type Theme } from "../support/helpers";

type Item = Record<string, any>;
const LESSON = "ctfl-1.1-what-is-testing";
// Every lesson file in the CTFL package (bundled by webpack at test build time).
const LESSON_IDS: string[] = (() => {
  const ctx = (require as unknown as { context: (dir: string, deep: boolean, re: RegExp) => { keys(): string[]; (k: string): { id: string } } }).context(
    "../../content/ctfl/v4.0.1/lessons",
    false,
    /\.json$/,
  );
  return ctx.keys().map((k) => ctx(k).id).sort();
})();

function answerCorrectly(item: Item) {
  switch (item.format) {
    case "single-choice":
      cy.contains("label", item.options.find((o: Item) => o.id === item.correct).text).click();
      break;
    case "multiple-select":
      for (const id of item.correct) cy.contains("label", item.options.find((o: Item) => o.id === id).text).click();
      break;
    case "true-false":
      cy.contains("label", item.correct ? "True" : "False").click();
      break;
    case "matching":
      for (const p of item.prompts) cy.contains("label", p.text).invoke("attr", "for").then((id) => cy.get(`[id="${id}"]`).select(item.correct[p.id]));
      break;
    case "ordering":
      item.correct.forEach((id: string, target: number) => {
        const text = item.items.find((x: Item) => x.id === id).text;
        cy.get("ol > li").then(($lis) => {
          const at = [...$lis].findIndex((li) => li.textContent?.includes(text));
          for (let k = at; k > target; k--) cy.get(`button[aria-label='Move "${text}" up']`).click();
        });
      });
      break;
  }
}

// Every viewport in the light theme; the dark theme on a phone and on desktop.
const RUNS: [ViewportName, Theme][] = [
  ...(Object.keys(VIEWPORTS) as ViewportName[]).map((v): [ViewportName, Theme] => [v, "light"]),
  ["iphone-15", "dark"],
  ["desktop", "dark"],
];

for (const [viewport, theme] of RUNS) {
  describe(`accessibility and layout: ${viewport}, ${theme} theme`, () => {
    beforeEach(() => {
      useViewport(viewport);
      resetStorage(theme);
    });

    it("menu, new game, campaigns, map, lesson, profile and settings", () => {
      cy.contains("Begin your journey");
      auditPage(`${viewport} ${theme} menu (new player)`);
      cy.visit("/#/new");
      auditPage(`${viewport} ${theme} new game: name`);
      cy.get("#player-name").type("Ada");
      cy.contains("button", "Next").click();
      cy.contains("h1", "Build your adventurer");
      auditPage(`${viewport} ${theme} new game: adventurer`);
      cy.contains("button", "Next").click();
      cy.contains("h1", "Choose your crest");
      auditPage(`${viewport} ${theme} new game: crest`);
      cy.contains("button", "Set out").click();
      cy.contains("h1", "Choose a campaign");
      auditPage(`${viewport} ${theme} campaigns`);
      cy.visit("/#/campaign/ctfl");
      cy.contains("h1", "Realm of Foundations");
      auditPage(`${viewport} ${theme} campaign map (areas closed)`);
      cy.contains("h2 button", "Area 1").click().should("have.attr", "aria-expanded", "true");
      cy.contains("The Lantern of Purpose").should("be.visible");
      auditPage(`${viewport} ${theme} campaign map (area 1 open)`);
      cy.visit(`/#/lesson/${LESSON}`);
      cy.contains("Learning objectives");
      auditPage(`${viewport} ${theme} lesson intro`);
      cy.contains("button", "Begin the lesson").click();
      cy.get("article h1");
      auditPage(`${viewport} ${theme} lesson part`);
      cy.contains("button", "Report a problem").click();
      cy.get("dialog.drawer.is-open");
      auditPage(`${viewport} ${theme} report panel`);
      cy.get("dialog.drawer").contains("button", "Cancel").click();
      cy.get("dialog.drawer").should("not.have.attr", "open");
      // The ready screen after the last part shows the glossary links.
      const toEnd = () =>
        cy.get("body").then(($b) => {
          if ($b.find("a:contains('Face the challenge')").length) return;
          cy.contains("button", /Continue|Finish the lesson/).click();
          toEnd();
        });
      toEnd();
      auditPage(`${viewport} ${theme} lesson ready`);
      cy.visit("/#/profile");
      cy.contains("Knowledge mastery");
      auditPage(`${viewport} ${theme} profile`);
      for (const section of ["appearance", "achievements", "mastery"]) {
        cy.visit(`/#/profile/${section}`);
        cy.get("h1");
        auditPage(`${viewport} ${theme} profile ${section}`);
      }
      cy.visit("/#/settings");
      cy.contains("Your save");
      auditPage(`${viewport} ${theme} settings`);
      cy.visit("/#/glossary");
      cy.contains("h1", "Glossary");
      auditPage(`${viewport} ${theme} glossary`);
      cy.get("main li button").first().click();
      cy.get("dialog.drawer.is-open").contains("In simple terms");
      auditPage(`${viewport} ${theme} glossary term sheet`);
      cy.get("dialog.drawer.is-open").find('button[aria-label="Close"]').click();
      cy.get("dialog.drawer[open]").should("not.exist");
      cy.visit("/#/");
      cy.contains("Continue journey");
      auditPage(`${viewport} ${theme} menu (returning player)`);
    });

    // The first question of every quest, at phone sizes, where long answers squeeze the layout most.
    if (viewport === "iphone-15" || viewport === "small-phone")
      it("the first question of every quest", () => {
        createPlayer();
        for (const id of LESSON_IDS) {
          cy.visit(`/#/challenge/${id}`);
          cy.get("article h2");
          auditPage(`${viewport} ${theme} ${id} first question`);
        }
      });

    // Every question format, before and after checking the answer, then the results screen.
    if (viewport === "iphone-15" || viewport === "desktop")
      it("every challenge state and the quest-complete screen", () => {
        createPlayer();
        cy.visit(`/#/challenge/${LESSON}`);
        const step = (n: number) =>
          cy.get("body").then(($b) => {
            if ($b.find("h1:contains('Quest complete!')").length || n > 12) return;
            cy.get("article h2").invoke("text").then((stem) => {
              const item = (questions.items as Item[]).find((i) => stem.includes(i.stem))!;
              auditPage(`${viewport} ${theme} ${item.format} question`);
              answerCorrectly(item);
              cy.contains("button", "Check answer").click();
              cy.contains("Correct!");
              auditPage(`${viewport} ${theme} ${item.format} feedback`);
              cy.contains("button", /Next challenge|Finish quest/).click();
              step(n + 1);
            });
          });
        step(0);
        cy.contains("h1", "Quest complete!");
        auditPage(`${viewport} ${theme} quest complete`);
      });
  });
}

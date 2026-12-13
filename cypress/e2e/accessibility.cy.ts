// Accessibility (axe-core, WCAG 2.2 AA + best practices), sideways overflow and touch-target size,
// on every screen and challenge state, at iPhone 15 portrait/landscape, a small phone, and desktop.
/// <reference types="cypress" />
import questions from "../../content/ctfl/v4.0.1/questions/1.1-what-is-testing.json";
import { auditPage, createPlayer, resetStorage, useViewport, VIEWPORTS, type ViewportName } from "../support/helpers";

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

for (const viewport of Object.keys(VIEWPORTS) as ViewportName[]) {
  describe(`accessibility and layout: ${viewport}`, () => {
    beforeEach(() => {
      useViewport(viewport);
      resetStorage();
    });

    it("menu, new game, campaigns, map, lesson, profile and settings", () => {
      cy.contains("Begin your journey");
      auditPage(`${viewport} menu (new player)`);
      cy.visit("/#/new");
      auditPage(`${viewport} new game`);
      createPlayer();
      auditPage(`${viewport} campaigns`);
      cy.visit("/#/campaign/ctfl");
      cy.contains("h1", "Realm of Foundations");
      auditPage(`${viewport} campaign map`);
      cy.visit(`/#/lesson/${LESSON}`);
      cy.contains("Learning objectives");
      auditPage(`${viewport} lesson start`);
      // Last unit shows the glossary links.
      const toEnd = () =>
        cy.get("body").then(($b) => {
          if ($b.find("a:contains('Face the challenge')").length) return;
          cy.contains("button", "Continue").click();
          toEnd();
        });
      toEnd();
      auditPage(`${viewport} lesson end`);
      cy.contains("button", "Report a problem").click();
      auditPage(`${viewport} report form`);
      cy.visit("/#/profile");
      cy.contains("Knowledge mastery");
      auditPage(`${viewport} profile`);
      cy.visit("/#/settings");
      cy.contains("Your save");
      auditPage(`${viewport} settings`);
      cy.visit("/#/");
      cy.contains("Continue journey");
      auditPage(`${viewport} menu (returning player)`);
    });

    // The first question of every quest, at phone sizes, where long answers squeeze the layout most.
    if (viewport === "iphone-15" || viewport === "small-phone")
      it("the first question of every quest", () => {
        createPlayer();
        for (const id of LESSON_IDS) {
          cy.visit(`/#/challenge/${id}`);
          cy.get("article h2");
          auditPage(`${viewport} ${id} first question`);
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
              auditPage(`${viewport} ${item.format} question`);
              answerCorrectly(item);
              cy.contains("button", "Check answer").click();
              cy.contains("Correct!");
              auditPage(`${viewport} ${item.format} feedback`);
              cy.contains("button", /Next challenge|Finish quest/).click();
              step(n + 1);
            });
          });
        step(0);
        cy.contains("h1", "Quest complete!");
        auditPage(`${viewport} quest complete`);
      });
  });
}

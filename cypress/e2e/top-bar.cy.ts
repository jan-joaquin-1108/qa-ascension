// The top bar scrolls away with the page going down and slides back in, pinned, going up.
import { createPlayer, resetStorage } from "../support/helpers";

const barTop = (expected: number) =>
  cy.get("header.site-header").should(($h) => expect($h[0]!.getBoundingClientRect().top).to.be.closeTo(expected, 1));

it("top bar scrolls away going down and slides back in, pinned, going up", () => {
  cy.viewport(393, 852);
  resetStorage("light");
  createPlayer();
  cy.visit("/#/lesson/ctfl-1.1-what-is-testing");
  cy.contains("button", "Begin the lesson").click();
  cy.get("article h1");
  // Down a little: the bar moves up with the page, exactly as far.
  cy.scrollTo(0, 30);
  barTop(-30);
  // Far down: out of view.
  cy.scrollTo(0, 600);
  cy.get("header.site-header").should(($h) => expect($h[0]!.getBoundingClientRect().bottom).to.be.at.most(0.5));
  // A little up: it slides back in at the top, with a hairline under it.
  cy.scrollTo(0, 560);
  barTop(0);
  cy.get("header.site-header").should("have.class", "is-floating");
  cy.contains("header a", "Map").should("be.visible");
  // Down again: it scrolls away with the page from where it was.
  cy.scrollTo(0, 620);
  barTop(-60);
  // Back at the top: in place, no hairline.
  cy.scrollTo(0, 0);
  barTop(0);
  cy.get("header.site-header").should("not.have.class", "is-floating");
});

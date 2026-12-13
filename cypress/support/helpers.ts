/// <reference types="cypress" />
// Shared steps for the e2e specs. Imported explicitly (no global support file).
import type { AxeResults, Result } from "axe-core";

export const VIEWPORTS = {
  "iphone-15": [393, 852],
  "iphone-15-landscape": [852, 393],
  "small-phone": [320, 568],
  desktop: [1280, 900],
} as const;
export type ViewportName = keyof typeof VIEWPORTS;

export const useViewport = (name: ViewportName) => cy.viewport(VIEWPORTS[name][0], VIEWPORTS[name][1]);

export type Theme = "light" | "dark";

/** Deletes the app's IndexedDB so each test starts without a player, and fixes the colour theme
 *  (default light) so results do not depend on the machine's dark-mode setting. */
export function resetStorage(theme: Theme = "light") {
  cy.visit("/");
  cy.window().then(
    (win) =>
      new Cypress.Promise<void>((resolve) => {
        const req = win.indexedDB.deleteDatabase("qa-ascension");
        req.onsuccess = req.onerror = req.onblocked = () => resolve();
      }),
  );
  cy.window().then((win) => win.localStorage.setItem("qa-ascension-theme", theme));
  cy.reload();
  cy.get("html").should("have.attr", "data-theme", theme);
}

export function createPlayer(name = "Ada") {
  cy.visit("/#/new");
  cy.get("#player-name").type(name);
  cy.contains("button", "Next").click();
  cy.contains("h1", "Build your adventurer");
  cy.contains("button", "Next").click();
  cy.contains("h1", "Choose your crest");
  cy.contains("button", "Set out").click();
  cy.contains("h1", "Choose a campaign");
}

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

function describeViolations(violations: Result[]) {
  return violations
    .map((v) => `${v.impact ?? "?"} ${v.id}: ${v.help}\n${v.nodes.map((n) => `    ${n.target.join(" ")}  ${n.failureSummary?.split("\n")[1] ?? ""}`).join("\n")}`)
    .join("\n");
}

/** Waits for finite animations (fade-ins), so contrast is measured on final colours, not mid-fade. */
export function waitForEntranceAnimations() {
  // Screen changes start their cross-fade a frame or two after the hash changes, so keep looking
  // until no finite animation has been running for three frames in a row (or 10 s pass).
  cy.window({ log: false }).then((win) =>
    cy.wrap(
      new Cypress.Promise<void>((resolve) => {
        const deadline = Date.now() + 10000;
        let still = 0;
        const check = () => {
          const running = win.document
            .getAnimations()
            .filter((a) => a.playState !== "finished" && a.effect?.getComputedTiming().iterations !== Infinity);
          still = running.length ? 0 : still + 1;
          if (still >= 3 || Date.now() > deadline) return resolve();
          if (running.length) Promise.all(running.map((a) => a.finished.catch(() => undefined))).then(() => win.requestAnimationFrame(check));
          else win.requestAnimationFrame(check);
        };
        win.requestAnimationFrame(check);
      }),
      { log: false, timeout: 12000 },
    ),
  );
}

/** Runs axe-core on the current page and fails with a readable list of violations. */
export function checkA11y(label: string) {
  waitForEntranceAnimations();
  cy.readFile("node_modules/axe-core/axe.min.js", { log: false }).then((source: string) => {
    cy.window({ log: false }).then((win) => {
      const w = win as Window & { axe?: { run: (ctx: Document, opts: object) => Promise<AxeResults> } };
      if (!w.axe) w.eval(source);
      return cy.wrap(w.axe!.run(win.document, { runOnly: { type: "tag", values: AXE_TAGS }, resultTypes: ["violations"] }), { log: false, timeout: 20000 });
    });
  }).then((results) => {
    const violations = (results as unknown as AxeResults).violations;
    if (violations.length) Cypress.log({ name: "a11y", message: `${label}: ${violations.length} violation(s)` });
    expect(violations, `${label}: accessibility violations\n${describeViolations(violations)}`).to.have.length(0);
  });
}

/** The page must not scroll sideways at this viewport. */
export function checkNoHorizontalOverflow(label: string) {
  cy.window({ log: false }).then((win) => {
    const doc = win.document.documentElement;
    const wide = [...win.document.querySelectorAll<HTMLElement>("body *")]
      .filter((el) => el.getBoundingClientRect().right > win.innerWidth + 1)
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${el.className.toString().slice(0, 60)}`);
    expect(doc.scrollWidth, `${label}: page wider than viewport; widest elements: ${wide.join(", ")}`).to.be.at.most(win.innerWidth);
  });
}

/** Interactive controls must be at least 44x44 CSS px (Apple HIG / WCAG 2.5.5 target size). */
export function checkTouchTargets(label: string) {
  cy.window({ log: false }).then((win) => {
    const small = [...win.document.querySelectorAll<HTMLElement>("button, a[href], select, input:not([type=radio]):not([type=checkbox]):not(.sr-only), summary, label:has(input)")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const visible = r.width > 0 && r.height > 0 && win.getComputedStyle(el).visibility !== "hidden";
        // Inline text links inside paragraphs are exempt (WCAG 2.5.8 inline exception).
        const inline = el.tagName === "A" && el.closest("p") !== null;
        return visible && !inline && !el.closest(".sr-only") && (r.width < 44 || r.height < 44);
      })
      .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? el.getAttribute("aria-label") ?? "").trim().slice(0, 40)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    expect(small, `${label}: touch targets smaller than 44x44`).to.deep.equal([]);
  });
}

/** Radio buttons and checkboxes in one question must all render at the same size (none squeezed by long text). */
export function checkUniformAnswerControls(label: string) {
  cy.window({ log: false }).then((win) => {
    const widths = [...win.document.querySelectorAll<HTMLInputElement>("article input[type=radio], article input[type=checkbox]")]
      .filter((el) => !el.closest(".sr-only") && el.getBoundingClientRect().width > 0)
      .map((el) => Math.round(el.getBoundingClientRect().width));
    expect(new Set(widths).size, `${label}: answer controls have different widths ${widths.join(",")}`).to.be.at.most(1);
  });
}

/** The player's avatar appears at most once per screen (header badge and squish toy included). The picker's
 *  option tiles are choices, not the avatar, so they don't count. */
export function checkAvatarOnce(label: string) {
  cy.window({ log: false }).then((win) => {
    const bodies = [...win.document.querySelectorAll("image")].filter(
      (el) =>
        /\/art\/avatar\/[a-z]+-(squircle|circle|square|rhombus)\.png$/.test(el.getAttribute("href") ?? "") &&
        !el.closest("fieldset") &&
        // An avatar in its usual place hides (but stays in the page) while it is out as a toy.
        win.getComputedStyle(el).visibility !== "hidden",
    );
    expect(bodies.length, `${label}: avatars on screen`).to.be.at.most(1);
  });
}

/** Every picture on the screen loaded (a missing file shows as a broken or empty image). */
export function checkImagesLoaded(label: string) {
  cy.window({ log: false }).should((win) => {
    const broken = [...win.document.querySelectorAll("img")].filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute("src"));
    expect(broken, `${label}: images that did not load`).to.deep.equal([]);
  });
}

export function auditPage(label: string) {
  checkImagesLoaded(label);
  checkAvatarOnce(label);
  checkA11y(label);
  checkNoHorizontalOverflow(label);
  checkTouchTargets(label);
  checkUniformAnswerControls(label);
}

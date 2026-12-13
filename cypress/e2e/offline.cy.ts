// Installability and offline play: the web manifest is complete, the service worker takes control,
// and with the network cut the app still loads, navigates and saves progress.
/// <reference types="cypress" />

describe("installable PWA", () => {
  it("serves a complete web app manifest with working icons", () => {
    cy.visit("/");
    cy.get('link[rel="manifest"]').invoke("attr", "href").then((href) => {
      cy.request(href as string).then(({ body }) => {
        const m = typeof body === "string" ? JSON.parse(body) : body;
        expect(m).to.include({ name: "QA Ascension", short_name: "QA Ascension", display: "standalone" });
        expect(m.start_url).to.be.a("string");
        const sizes = m.icons.map((i: { sizes: string }) => i.sizes);
        expect(sizes).to.include.members(["192x192", "512x512"]);
        expect(m.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).to.equal(true);
        for (const icon of m.icons) cy.request(icon.src).its("headers.content-type").should("include", "image/png");
      });
    });
    cy.get('link[rel="apple-touch-icon"]').invoke("attr", "href").then((href) => cy.request(href as string).its("status").should("eq", 200));
    cy.get('link[rel="icon"]').invoke("attr", "href").then((href) => cy.request(href as string).its("headers.content-type").should("include", "image/png"));
    cy.get('meta[name="viewport"]').should("have.attr", "content").and("include", "viewport-fit=cover");
    cy.get('meta[name="apple-mobile-web-app-capable"]').should("have.attr", "content", "yes");
  });
});

describe("offline play", () => {
  const origin = "http://localhost:4174"; // OFFLINE_PORT in cypress.config.ts
  after(() => cy.task("offlineServer:stop"));

  it("keeps working, and saving, with the server gone after the first visit", () => {
    cy.task("offlineServer:start");
    cy.visit(`${origin}/`);
    // Wait until the service worker has installed, precached the app and controls the page.
    // Polled with a deadline: navigator.serviceWorker.ready never settles when no worker registers.
    cy.window().then((win) => {
      const deadline = Date.now() + 20000;
      const poll = (): Promise<boolean> =>
        win.navigator.serviceWorker.getRegistration().then((reg) =>
          reg?.active ? true : Date.now() > deadline ? false : new Promise((r) => setTimeout(r, 250)).then(poll),
        );
      return cy.wrap(poll(), { timeout: 25000 }).should("equal", true, "service worker installed and active");
    });
    cy.reload();
    cy.window().its("navigator.serviceWorker.controller").should("not.be.null");
    cy.visit(`${origin}/#/new`);
    cy.get("#player-name").type("Offline Ada");
    cy.contains("button", "Next").click();
    cy.contains("button", "Next").click();
    cy.contains("button", "Set out").click();
    cy.contains("h1", "Choose a campaign");

    cy.task("offlineServer:stop");
    // Guard: the network really is gone for this origin.
    cy.window()
      .then((win) => win.fetch(`${origin}/?probe=${Date.now()}`, { cache: "no-store" }).then((r) => (r.ok ? "online" : "offline"), () => "offline"))
      .should("eq", "offline");

    cy.reload(); // full page load, served by the service worker
    cy.contains("h1", "Choose a campaign");
    cy.contains("Offline Ada");
    cy.window().then((win) => (win.location.hash = "#/campaign/ctfl"));
    cy.contains("h2 button", "Area 1").click();
    cy.contains("The Lantern of Purpose").click();
    cy.contains("Learning objectives");
    cy.contains("a", "Skip to the challenge").click();
    // Answer whatever is first; correctness doesn't matter here, saving does.
    cy.get("article label:has(input)").first().click();
    cy.get("article").then(($a) => {
      const extra = $a.find("label:has(input[type=checkbox])");
      if (extra.length > 1) cy.wrap(extra.eq(1)).click();
    });
    cy.contains("button", "Check answer").click();
    cy.contains(/Correct!|Not quite/);

    cy.reload();
    cy.window().then((win) => (win.location.hash = "#/profile"));
    cy.contains("Offline Ada");
    cy.contains("a", "Knowledge mastery").click();
    cy.contains("td", /% of 1 question/);
  });
});

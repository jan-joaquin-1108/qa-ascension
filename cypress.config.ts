import { defineConfig } from "cypress";
import { preview, type PreviewServer } from "vite";

// A second server over the same build, which the offline test can stop: with it gone, only the
// service worker can answer, so a passing run proves real offline support.
const OFFLINE_PORT = 4174;
let offlineServer: PreviewServer | undefined;

export default defineConfig({
  e2e: {
    // The top bar slides in pinned when the page scrolls up; centring keeps it off the element.
    scrollBehavior: "center",
    baseUrl: "http://localhost:4173",
    specPattern: "cypress/e2e/**/*.cy.ts",
    supportFile: false,
    video: false,
    defaultCommandTimeout: 20000, // service-worker install and axe audits can be slow on CI machines
    viewportWidth: 393, // iPhone 15: the app is mobile-first
    viewportHeight: 852,
    setupNodeEvents(on) {
      on("task", {
        async "offlineServer:start"() {
          offlineServer ??= await preview({ preview: { port: OFFLINE_PORT, strictPort: true }, logLevel: "silent" });
          return null;
        },
        async "offlineServer:stop"() {
          await new Promise<void>((resolve) => offlineServer?.httpServer.close(() => resolve()) ?? resolve());
          offlineServer?.httpServer.closeAllConnections?.();
          offlineServer = undefined;
          return null;
        },
      });
    },
  },
});

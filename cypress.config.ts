import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:4173",
    specPattern: "cypress/e2e/**/*.cy.ts",
    supportFile: false,
    video: false,
    viewportWidth: 390, // phone-sized by default: the app is mobile-first
    viewportHeight: 844,
  },
});

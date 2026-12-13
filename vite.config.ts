import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// BASE_PATH lets the same build serve from a sub-path (GitHub Pages: /qa-ascension/).
const base = process.env.BASE_PATH ?? "/";

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/favicon-48.png", "icons/apple-touch-icon.png"],
      manifest: {
        name: "QA Ascension",
        short_name: "QA Ascension",
        description: "A fantasy learning quest through the ISTQB syllabi.",
        theme_color: "#f4f4f2",
        background_color: "#f4f4f2",
        display: "standalone",
        start_url: ".",
        scope: ".",
        id: "qa-ascension",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: { globPatterns: ["**/*.{js,css,html,svg,png,wav}", "**/rokkitt-latin-wght-normal-*.woff2", "**/rokkitt-latin-ext-wght-normal-*.woff2"] },
    }),
  ],
  // One ~150 KB gzipped bundle (React, Zod, Dexie) is fine for an offline-first PWA; split when it grows.
  build: { chunkSizeWarningLimit: 700 },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});

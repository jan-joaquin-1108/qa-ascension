import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./app/App.tsx";
import { GameProvider } from "./app/store.tsx";
import { applyTheme, watchSystemTheme } from "./app/theme.ts";
import "@fontsource-variable/rokkitt/wght.css";
import "./styles/index.css";

registerSW({ immediate: true });
applyTheme();
watchSystemTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GameProvider>
      <App />
    </GameProvider>
  </StrictMode>,
);

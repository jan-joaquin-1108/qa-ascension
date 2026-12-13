import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./app/App.tsx";
import { GameProvider } from "./app/store.tsx";
import { unlockOnFirstGesture } from "./app/sound.ts";
import { installUiSounds } from "./app/ui-sounds.ts";
import { applyTheme, watchSystemTheme } from "./app/theme.ts";
import "@fontsource-variable/rokkitt/wght.css";
import "./styles/index.css";

registerSW({ immediate: true });
applyTheme();
watchSystemTheme();
unlockOnFirstGesture();
installUiSounds();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GameProvider>
      <App />
    </GameProvider>
  </StrictMode>,
);

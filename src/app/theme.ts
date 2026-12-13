// Colour theme: a per-device display preference kept in localStorage, not in the save file
// (a save imported on another device should not change how that screen looks).
// index.html applies it before the first paint; this module keeps it in step afterwards.
export type ThemePreference = "system" | "light" | "dark";
export type Theme = "light" | "dark";

export const THEME_KEY = "qa-ascension-theme";
/** Page backgrounds, for the browser/OS chrome (meta theme-color). Keep in step with index.css. */
export const THEME_COLORS: Record<Theme, string> = { light: "#f4f4f2", dark: "#161616" };

export function resolveTheme(pref: ThemePreference, systemPrefersDark: boolean): Theme {
  return pref === "system" ? (systemPrefersDark ? "dark" : "light") : pref;
}

export function parsePreference(value: string | null): ThemePreference {
  return value === "light" || value === "dark" ? value : "system";
}

export function readThemePreference(): ThemePreference {
  try {
    return parsePreference(localStorage.getItem(THEME_KEY));
  } catch {
    return "system"; // storage blocked
  }
}

const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

export function applyTheme(pref = readThemePreference()) {
  const theme = resolveTheme(pref, darkQuery().matches);
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
}

export function setThemePreference(pref: ThemePreference) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {
    // storage blocked: the choice still applies until the page reloads
  }
  applyTheme(pref);
}

/** Follow the device's light/dark switch while the preference is "system". */
export function watchSystemTheme() {
  darkQuery().addEventListener("change", () => applyTheme());
}

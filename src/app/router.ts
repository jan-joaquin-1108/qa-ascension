// Minimal hash router: works on static hosting (GitHub Pages) with no server rewrites,
// and keeps the browser back button working.
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { motionReduced } from "./motion.ts";

export type Route =
  | { name: "menu" }
  | { name: "new-game" }
  | { name: "profile"; section?: "appearance" | "achievements" | "mastery" }
  | { name: "campaigns" }
  | { name: "campaign"; syllabus: string }
  | { name: "lesson"; lessonId: string }
  | { name: "challenge"; lessonId: string }
  | { name: "settings" }
  | { name: "not-found" };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [head, arg] = parts;
  switch (head) {
    case undefined:
      return { name: "menu" };
    case "new":
      return { name: "new-game" };
    case "profile":
      if (arg === undefined) return { name: "profile" };
      return arg === "appearance" || arg === "achievements" || arg === "mastery" ? { name: "profile", section: arg } : { name: "not-found" };
    case "campaigns":
      return { name: "campaigns" };
    case "settings":
      return { name: "settings" };
    case "campaign":
      return arg ? { name: "campaign", syllabus: arg } : { name: "not-found" };
    case "lesson":
      return arg ? { name: "lesson", lessonId: arg } : { name: "not-found" };
    case "challenge":
      return arg ? { name: "challenge", lessonId: arg } : { name: "not-found" };
    default:
      return { name: "not-found" };
  }
}

export const href = (path: string) => `#/${path.replace(/^\//, "")}`;

export function navigate(path: string) {
  window.location.hash = href(path);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      const show = () => {
        setRoute(parseHash(window.location.hash));
        window.scrollTo(0, 0);
      };
      // Cross-fade between screens where the browser supports View Transitions.
      if (document.startViewTransition && !motionReduced()) document.startViewTransition(() => flushSync(show));
      else show();
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

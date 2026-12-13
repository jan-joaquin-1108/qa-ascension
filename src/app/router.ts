// Minimal hash router: works on static hosting (GitHub Pages) with no server rewrites,
// and keeps the browser back button working.
import { useEffect, useState } from "react";

export type Route =
  | { name: "menu" }
  | { name: "new-game" }
  | { name: "profile" }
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
      return { name: "profile" };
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
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

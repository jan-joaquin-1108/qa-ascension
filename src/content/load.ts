// Loads every content package bundled from content/ at build time and validates it.
// A package that fails validation is reported and left out, never shown half-broken.
import type { ContentPackage } from "../schemas/content.ts";
import { validatePackage } from "./validate.ts";

const syllabi = import.meta.glob("/content/*/*/syllabus.json", { eager: true, import: "default" });
const lessons = import.meta.glob("/content/*/*/lessons/*.json", { eager: true, import: "default" });
const questions = import.meta.glob("/content/*/*/questions/*.json", { eager: true, import: "default" });
const glossaries = import.meta.glob("/content/*/*/glossary.json", { eager: true, import: "default" });

export interface LoadedContent {
  packages: ContentPackage[];
  problems: string[];
}

function load(): LoadedContent {
  const packages: ContentPackage[] = [];
  const problems: string[] = [];
  for (const [file, syllabus] of Object.entries(syllabi)) {
    const dir = file.replace(/syllabus\.json$/, "");
    const pick = (all: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(all).filter(([f]) => f.startsWith(dir)));
    const result = validatePackage({ syllabus, lessons: pick(lessons), itemFiles: pick(questions), glossary: glossaries[`${dir}glossary.json`] });
    if (result.pkg) packages.push(result.pkg);
    else problems.push(`${dir}: ${result.errors.length} error(s): ${result.errors.slice(0, 3).join(" | ")}`);
  }
  packages.sort((a, b) => a.syllabus.campaign.order - b.syllabus.campaign.order);
  return { packages, problems };
}

export const content = load();

/** The quest after this one in syllabus order (chapter, section, then id), or null at the end. */
export function nextLesson(lessonId: string) {
  const found = findLesson(lessonId);
  if (!found) return null;
  const { pkg } = found;
  const order = pkg.syllabus.chapters.flatMap((c) => c.sections.map((s) => s.id));
  const sorted = [...pkg.lessons].sort((a, b) => order.indexOf(a.section) - order.indexOf(b.section) || a.id.localeCompare(b.id));
  return sorted[sorted.findIndex((l) => l.id === lessonId) + 1] ?? null;
}

export function findLesson(lessonId: string) {
  for (const pkg of content.packages) {
    const lesson = pkg.lessons.find((l) => l.id === lessonId);
    if (lesson) return { pkg, lesson };
  }
  return null;
}

#!/usr/bin/env node
// Validates every content package under content/<syllabus>/<version>/ and keeps each package's
// coverage.json in sync. Runs with Node's built-in TypeScript type stripping (Node >= 22.18).
//
//   node scripts/validate-content.ts           check: fails on errors or a stale coverage.json
//   node scripts/validate-content.ts --write   also rewrites coverage.json files

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { coverageMatrix, validatePackage, type ReferenceIndex } from "../src/content/validate.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = path.join(ROOT, "content");
const write = process.argv.includes("--write");

const readJson = (p: string): unknown => JSON.parse(readFileSync(p, "utf8"));
const jsonFiles = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => path.join(dir, f))
    : [];

const manifest = readJson(path.join(ROOT, "references/istqb/manifest.json")) as {
  documents: { key: string; sha256: string }[];
};
const refs: ReferenceIndex = {
  docKeys: new Set(manifest.documents.map((d) => d.key)),
  sha256: Object.fromEntries(manifest.documents.map((d) => [d.key, d.sha256])),
};

let failed = false;
for (const syllabusDir of readdirSync(CONTENT, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  for (const versionDir of readdirSync(path.join(CONTENT, syllabusDir.name), { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const dir = path.join(CONTENT, syllabusDir.name, versionDir.name);
    const rel = path.relative(ROOT, dir);
    const syllabusFile = path.join(dir, "syllabus.json");
    if (!existsSync(syllabusFile)) {
      console.log(`- ${rel}: no syllabus.json, skipped`);
      continue;
    }
    const raw = {
      syllabus: readJson(syllabusFile),
      lessons: Object.fromEntries(jsonFiles(path.join(dir, "lessons")).map((f) => [path.relative(ROOT, f), readJson(f)])),
      itemFiles: Object.fromEntries(jsonFiles(path.join(dir, "questions")).map((f) => [path.relative(ROOT, f), readJson(f)])),
      glossary: existsSync(path.join(dir, "glossary.json")) ? readJson(path.join(dir, "glossary.json")) : undefined,
    };
    const result = validatePackage(raw, refs);
    console.log(`\n${rel}: ${Object.keys(raw.lessons).length} lesson file(s), ${Object.keys(raw.itemFiles).length} question file(s)`);
    for (const e of result.errors) console.log(`  ERROR    ${e}`);
    for (const w of result.warnings) console.log(`  warning  ${w}`);
    if (!result.pkg) {
      failed = true;
      continue;
    }
    const matrix = coverageMatrix(result.pkg);
    const coverageFile = path.join(dir, "coverage.json");
    const next = JSON.stringify(matrix, null, 2) + "\n";
    const current = existsSync(coverageFile) ? readFileSync(coverageFile, "utf8") : "";
    if (write) {
      if (current !== next) writeFileSync(coverageFile, next);
      console.log(`  coverage.json ${current === next ? "unchanged" : "written"}`);
    } else if (current !== next) {
      failed = true;
      console.log("  ERROR    coverage.json is out of date: run npm run content:coverage");
    }
    const s = matrix.summary;
    console.log(
      `  coverage: ${s.objectives} objectives, ${s.complete} complete, ${s.unverified} unverified, ${s.incomplete} incomplete, ${s.missing} missing` +
        (s.syllabusComplete ? " (syllabus complete)" : ""),
    );
  }
}
console.log(failed ? "\nContent validation FAILED." : "\nContent validation passed (structure and traceability only, not accuracy).");
process.exit(failed ? 1 : 0);

// Deterministic integrity checks for a syllabus content package, plus the coverage matrix.
// These checks prove structure and traceability, never educational accuracy.
import {
  AssessmentItem,
  GlossaryFile,
  ItemFile,
  KLevel,
  Lesson,
  Syllabus,
  type ContentPackage,
  type ContentStatus,
  type GlossaryTerm,
} from "../schemas/content.ts";

export interface RawPackage {
  syllabus: unknown;
  lessons: Record<string, unknown>; // file path -> JSON
  itemFiles: Record<string, unknown>; // file path -> JSON
  glossary?: unknown; // glossary.json, if the package has one
}

/** How a term or alias is compared: case and spacing ignored. */
export const termKey = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Facts from references/istqb/manifest.json; optional so the app can validate without it. */
export interface ReferenceIndex {
  docKeys: Set<string>;
  sha256: Record<string, string>;
}

export interface ValidationResult {
  errors: string[];
  warnings: string[];
  pkg: ContentPackage | null;
}

const K_ORDER: Record<KLevel, number> = { K1: 1, K2: 2, K3: 3, K4: 4 };
export const kRank = (k: KLevel) => K_ORDER[k];

function issuePath(issues: { path: PropertyKey[]; message: string }[]) {
  return issues.map((i) => `${i.path.map(String).join(".") || "(root)"}: ${i.message}`).join("; ");
}

export function validatePackage(raw: RawPackage, refs?: ReferenceIndex): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const sy = Syllabus.safeParse(raw.syllabus);
  if (!sy.success) return { errors: [`syllabus.json: ${issuePath(sy.error.issues)}`], warnings, pkg: null };
  const syllabus = sy.data;

  const lessons: Lesson[] = [];
  for (const [file, json] of Object.entries(raw.lessons)) {
    const r = Lesson.safeParse(json);
    if (r.success) lessons.push(r.data);
    else errors.push(`${file}: ${issuePath(r.error.issues)}`);
  }
  const items: AssessmentItem[] = [];
  for (const [file, json] of Object.entries(raw.itemFiles)) {
    const r = ItemFile.safeParse(json);
    if (r.success) items.push(...r.data.items);
    else errors.push(`${file}: ${issuePath(r.error.issues)}`);
  }

  // Syllabus internals
  const sectionIds = new Set(syllabus.chapters.flatMap((c) => c.sections.map((s) => s.id)));
  const loById = new Map(syllabus.learningObjectives.map((lo) => [lo.id, lo]));
  dupes(syllabus.learningObjectives.map((l) => l.id), "learning objective", errors);
  dupes([...syllabus.chapters.flatMap((c) => c.sections.map((s) => s.id))], "section", errors);
  for (const lo of syllabus.learningObjectives)
    if (!sectionIds.has(lo.section)) errors.push(`${lo.id}: section ${lo.section} is not in the chapter list`);
  for (const c of syllabus.chapters)
    for (const s of c.sections)
      if (!s.id.startsWith(`${c.number}.`)) errors.push(`section ${s.id} is listed under chapter ${c.number}`);

  if (syllabus.exam) {
    const e = syllabus.exam;
    if (e.passScore > e.points) errors.push(`exam: pass score ${e.passScore} exceeds ${e.points} points`);
    if (e.questions > e.points) errors.push(`exam: ${e.questions} questions but only ${e.points} points`);
    if (e.extendedMinutes && e.extendedMinutes < e.minutes) errors.push("exam: extended time shorter than standard time");
    if (e.objectiveDistribution) {
      for (const k of Object.keys(e.objectiveDistribution))
        if (!loById.has(k)) errors.push(`exam: distribution references unknown objective ${k}`);
      const total = Object.values(e.objectiveDistribution).reduce((a, b) => a + b, 0);
      if (total !== e.questions) errors.push(`exam: distribution sums to ${total}, expected ${e.questions}`);
    }
  }

  // References to pinned documents
  if (refs) {
    const expected = refs.sha256[syllabus.source.doc];
    if (!expected) errors.push(`syllabus source doc "${syllabus.source.doc}" is not in the reference manifest`);
    else if (expected !== syllabus.source.sha256)
      errors.push(`syllabus source sha256 differs from the reference manifest (content built from a different file?)`);
  }
  const checkRefs = (owner: string, list: { doc: string }[]) => {
    if (!refs) return;
    for (const r of list) if (!refs.docKeys.has(r.doc)) errors.push(`${owner}: unknown source document "${r.doc}"`);
  };
  checkRefs("exam", syllabus.exam?.sourceRefs ?? []);

  // Items
  const itemById = new Map<string, AssessmentItem>();
  dupes(items.map((i) => i.id), "assessment item", errors);
  for (const item of items) {
    itemById.set(item.id, item);
    const where = `item ${item.id}`;
    checkRefs(where, item.sourceRefs);
    errors.push(...checkAnswerKey(item).map((e) => `${where}: ${e}`));
    let maxK = 0;
    for (const id of item.learningObjectives) {
      const lo = loById.get(id);
      if (!lo) errors.push(`${where}: unknown learning objective ${id}`);
      else maxK = Math.max(maxK, kRank(lo.kLevel));
    }
    if (maxK && kRank(item.kLevel) > maxK)
      errors.push(`${where}: K-level ${item.kLevel} is above its learning objectives' level K${maxK}`);
    if (item.verification.status === "draft") warnings.push(`${where}: draft (not yet source-checked)`);
    if (item.verification.status === "needs-revision") warnings.push(`${where}: marked needs-revision`);
  }

  // Lessons
  dupes(lessons.map((l) => l.id), "lesson", errors);
  for (const lesson of lessons) {
    const where = `lesson ${lesson.id}`;
    if (lesson.syllabus !== syllabus.id || lesson.syllabusVersion !== syllabus.version)
      errors.push(`${where}: belongs to ${lesson.syllabus} ${lesson.syllabusVersion}, not ${syllabus.id} ${syllabus.version}`);
    if (!sectionIds.has(lesson.section)) errors.push(`${where}: unknown section ${lesson.section}`);
    dupes(lesson.units.map((u) => u.id), `unit in ${lesson.id}`, errors);
    for (const id of lesson.learningObjectives) {
      const lo = loById.get(id);
      if (!lo) errors.push(`${where}: unknown learning objective ${id}`);
      else if (lo.section !== lesson.section) warnings.push(`${where}: objective ${id} belongs to section ${lo.section}`);
    }
    for (const u of lesson.units) {
      checkRefs(`${where} unit ${u.id}`, u.sourceRefs);
      if (u.kind !== "original-example" && u.kind !== "supplementary" && !u.sourceRefs.length)
        errors.push(`${where} unit ${u.id}: ${u.kind} content needs a source reference`);
    }
    dupes(lesson.challenge, `challenge entry in ${lesson.id}`, errors);
    for (const id of lesson.challenge) {
      const item = itemById.get(id);
      if (!item) errors.push(`${where}: challenge references unknown item ${id}`);
      else if (item.pool !== "practice") errors.push(`${where}: challenge uses exam-pool item ${id}`);
      else if (!item.learningObjectives.some((lo) => lesson.learningObjectives.includes(lo)))
        warnings.push(`${where}: item ${id} tests none of the lesson's objectives`);
    }
  }

  // Glossary: every term a lesson lists is explained, once, with a source.
  let glossary: GlossaryTerm[] = [];
  if (raw.glossary !== undefined) {
    const g = GlossaryFile.safeParse(raw.glossary);
    if (!g.success) errors.push(`glossary.json: ${issuePath(g.error.issues)}`);
    else {
      glossary = g.data.terms;
      if (g.data.syllabus !== syllabus.id || g.data.syllabusVersion !== syllabus.version)
        errors.push(`glossary.json: belongs to ${g.data.syllabus} ${g.data.syllabusVersion}, not ${syllabus.id} ${syllabus.version}`);
    }
  }
  dupes(glossary.map((t) => t.id), "glossary term", errors);
  const termByKey = new Map<string, GlossaryTerm>();
  for (const t of glossary) {
    checkRefs(`glossary term ${t.id}`, t.sourceRefs);
    for (const name of [t.term, ...t.aliases]) {
      const other = termByKey.get(termKey(name));
      if (other) errors.push(`glossary: "${name}" is used by both ${other.id} and ${t.id}`);
      termByKey.set(termKey(name), t);
    }
  }
  for (const lesson of lessons)
    for (const name of lesson.glossaryTerms)
      if (!termByKey.has(termKey(name))) errors.push(`lesson ${lesson.id}: glossary term "${name}" has no entry in glossary.json`);

  const pkg = errors.length ? null : { syllabus, lessons, items, glossary };
  return { errors, warnings, pkg };
}

function dupes(ids: string[], what: string, errors: string[]) {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) errors.push(`duplicate ${what} id ${id}`);
    seen.add(id);
  }
}

export function checkAnswerKey(item: AssessmentItem): string[] {
  const errs: string[] = [];
  const uniq = (ids: string[], what: string) => {
    if (new Set(ids).size !== ids.length) errs.push(`duplicate ${what} ids`);
  };
  switch (item.format) {
    case "single-choice":
    case "multiple-select": {
      const optionIds = item.options.map((o) => o.id);
      uniq(optionIds, "option");
      const correct = item.format === "single-choice" ? [item.correct] : item.correct;
      uniq(correct, "correct-answer");
      for (const c of correct) if (!optionIds.includes(c)) errs.push(`answer key "${c}" is not an option`);
      if (item.format === "multiple-select" && correct.length >= optionIds.length)
        errs.push("every option is correct; nothing to choose");
      for (const id of optionIds) {
        const wrong = !correct.includes(id);
        if (wrong && !item.distractorExplanations[id]) errs.push(`missing explanation for wrong option "${id}"`);
      }
      for (const id of Object.keys(item.distractorExplanations))
        if (!optionIds.includes(id) || correct.includes(id)) errs.push(`distractor explanation for "${id}" matches no wrong option`);
      break;
    }
    case "matching": {
      const p = item.prompts.map((x) => x.id);
      const c = item.choices.map((x) => x.id);
      uniq(p, "prompt");
      uniq(c, "choice");
      const keys = Object.keys(item.correct);
      if (keys.length !== p.length || !p.every((id) => keys.includes(id))) errs.push("answer key must map every prompt");
      for (const v of Object.values(item.correct)) if (!c.includes(v)) errs.push(`answer key choice "${v}" does not exist`);
      break;
    }
    case "ordering": {
      const ids = item.items.map((x) => x.id);
      uniq(ids, "item");
      if (item.correct.length !== ids.length || !ids.every((id) => item.correct.includes(id)))
        errs.push("answer key must be a permutation of the items");
      break;
    }
    case "numeric":
      if (!Number.isFinite(item.correct)) errs.push("answer is not a finite number");
      break;
    case "true-false":
      break;
  }
  return errs;
}

// ---- Coverage matrix ---------------------------------------------------------------------------

export type CoverageStatus = "missing" | "incomplete" | "unverified" | "complete";

export interface ObjectiveCoverage {
  id: string;
  section: string;
  kLevel: KLevel;
  lessons: string[];
  practiceItems: number;
  examItems: number;
  itemsAtObjectiveLevel: number;
  lowestStatus: ContentStatus | null;
  status: CoverageStatus;
  gaps: string[];
}

export const MIN_PRACTICE_ITEMS = 3;
const STATUS_RANK: Record<ContentStatus, number> = { "needs-revision": 0, draft: 1, "source-checked": 2, "human-reviewed": 3 };

export function coverageMatrix(pkg: ContentPackage) {
  const objectives: ObjectiveCoverage[] = pkg.syllabus.learningObjectives.map((lo) => {
    const lessons = pkg.lessons.filter((l) => l.learningObjectives.includes(lo.id));
    const items = pkg.items.filter((i) => i.learningObjectives.includes(lo.id));
    const practice = items.filter((i) => i.pool === "practice");
    const atLevel = items.filter((i) => i.kLevel === lo.kLevel).length;
    const statuses = [...lessons.map((l) => l.verification.status), ...items.map((i) => i.verification.status)];
    const lowest = statuses.length ? statuses.reduce((a, b) => (STATUS_RANK[a] <= STATUS_RANK[b] ? a : b)) : null;

    const gaps: string[] = [];
    if (!lessons.length) gaps.push("no lesson");
    if (practice.length < MIN_PRACTICE_ITEMS) gaps.push(`${practice.length}/${MIN_PRACTICE_ITEMS} practice items`);
    if (!atLevel) gaps.push(`no item at ${lo.kLevel}`);
    let status: CoverageStatus;
    if (!lessons.length && !items.length) status = "missing";
    else if (gaps.length) status = "incomplete";
    else if (lowest !== "human-reviewed") status = "unverified";
    else status = "complete";
    return {
      id: lo.id,
      section: lo.section,
      kLevel: lo.kLevel,
      lessons: lessons.map((l) => l.id),
      practiceItems: practice.length,
      examItems: items.length - practice.length,
      itemsAtObjectiveLevel: atLevel,
      lowestStatus: lowest,
      status,
      gaps,
    };
  });
  const count = (s: CoverageStatus) => objectives.filter((o) => o.status === s).length;
  return {
    syllabus: pkg.syllabus.id,
    version: pkg.syllabus.version,
    rules: `An objective is complete when it has a lesson, at least ${MIN_PRACTICE_ITEMS} practice items, at least one item at its own K-level, and all of that content is human-reviewed.`,
    summary: {
      objectives: objectives.length,
      complete: count("complete"),
      unverified: count("unverified"),
      incomplete: count("incomplete"),
      missing: count("missing"),
      syllabusComplete: objectives.every((o) => o.status === "complete"),
    },
    objectives,
  };
}
export type CoverageMatrix = ReturnType<typeof coverageMatrix>;

// Educational content model, schema version 1.
// Content lives in content/<syllabus>/<version>/ as JSON and is validated with these schemas
// at build time (npm run content:validate) and again when the app loads it.
// Structural validity is not proof of educational accuracy: see docs/content-guidelines/.
import { z } from "zod";

export const CONTENT_SCHEMA_VERSION = 1;

export const KLevel = z.enum(["K1", "K2", "K3", "K4"]);
export type KLevel = z.infer<typeof KLevel>;

/** Review state of a piece of content. AI-written content starts as draft. */
export const ContentStatus = z.enum(["draft", "source-checked", "human-reviewed", "needs-revision"]);
export type ContentStatus = z.infer<typeof ContentStatus>;

/** What kind of statement a lesson unit makes, so learners can tell official content from ours. */
export const ContentKind = z.enum([
  "syllabus-concept", // restates an official definition or concept (paraphrased, cited)
  "original-explanation", // our own explanation of an official concept
  "original-example", // invented example illustrating a concept
  "supplementary", // practical knowledge beyond the syllabus; never examinable
]);
export type ContentKind = z.infer<typeof ContentKind>;

export const Difficulty = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof Difficulty>;

const Id = z.string().regex(/^[a-z0-9][a-z0-9.-]*$/, "lowercase id: letters, digits, dot, dash");

/** A citation into a document pinned in references/istqb/manifest.json. */
export const SourceRef = z.object({
  doc: z.string().min(1), // manifest document key, e.g. "ctfl-syllabus"
  section: z.string().min(1), // section number or label in that document, e.g. "1.1.2"
  note: z.string().optional(),
});
export type SourceRef = z.infer<typeof SourceRef>;

export const Verification = z.object({
  status: ContentStatus,
  revision: z.number().int().positive(),
  checkedBy: z.string().optional(), // who did the latest source check / review
  checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().optional(),
});
export type Verification = z.infer<typeof Verification>;

// ---- Syllabus package ------------------------------------------------------------------------

export const LearningObjective = z.object({
  id: z.string().regex(/^[A-Z]+-\d+\.\d+\.\d+$/, "official LO id, e.g. FL-1.1.1"),
  section: z.string().regex(/^\d+\.\d+$/),
  kLevel: KLevel,
  text: z.string().min(1),
});
export type LearningObjective = z.infer<typeof LearningObjective>;

export const Section = z.object({ id: z.string().regex(/^\d+\.\d+$/), title: z.string().min(1) });
export const Chapter = z.object({
  number: z.number().int().positive(),
  title: z.string().min(1),
  minutes: z.number().int().positive(),
  areaName: z.string().min(1), // fantasy area name for the campaign map
  sections: z.array(Section).min(1),
});
export type Chapter = z.infer<typeof Chapter>;

export const ExamSpec = z.object({
  questions: z.number().int().positive(),
  points: z.number().int().positive(),
  passScore: z.number().int().positive(),
  minutes: z.number().int().positive(),
  extendedMinutes: z.number().int().positive().optional(), // +25% for non-native speakers
  objectiveDistribution: z.record(z.string(), z.number().int().nonnegative()).nullable(),
  sourceRefs: z.array(SourceRef).min(1),
  verification: Verification,
});
export type ExamSpec = z.infer<typeof ExamSpec>;

export const Syllabus = z.object({
  schemaVersion: z.literal(CONTENT_SCHEMA_VERSION),
  id: Id,
  version: z.string().min(1),
  officialTitle: z.string().min(1),
  shortName: z.string().min(1),
  campaign: z.object({ name: z.string().min(1), tagline: z.string().min(1), order: z.number().int() }),
  source: z.object({
    doc: z.string().min(1),
    title: z.string().min(1),
    version: z.string().min(1),
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
  }),
  attribution: z.string().min(1),
  chapters: z.array(Chapter).min(1),
  learningObjectives: z.array(LearningObjective).min(1),
  exam: ExamSpec.nullable(),
});
export type Syllabus = z.infer<typeof Syllabus>;

// ---- Lessons ---------------------------------------------------------------------------------

/** Lesson text: paragraphs, and bullet lists as arrays of strings. `**bold**` marks terms. */
export const Block = z.union([z.string().min(1), z.object({ list: z.array(z.string().min(1)).min(1) })]);
export type Block = z.infer<typeof Block>;

export const LessonUnit = z.object({
  id: Id,
  title: z.string().min(1),
  role: z.enum(["explanation", "distinction", "example", "misconceptions", "takeaways"]),
  kind: ContentKind,
  body: z.array(Block).min(1),
  sourceRefs: z.array(SourceRef),
});
export type LessonUnit = z.infer<typeof LessonUnit>;

export const Lesson = z.object({
  schemaVersion: z.literal(CONTENT_SCHEMA_VERSION),
  id: Id,
  syllabus: Id,
  syllabusVersion: z.string(),
  section: z.string().regex(/^\d+\.\d+$/),
  title: z.string().min(1),
  questName: z.string().min(1),
  minutes: z.number().int().positive(),
  learningObjectives: z.array(z.string()).min(1),
  glossaryTerms: z.array(z.string()),
  units: z.array(LessonUnit).min(1),
  challenge: z.array(Id).min(1), // assessment item ids, in order
  verification: Verification,
});
export type Lesson = z.infer<typeof Lesson>;

// ---- Assessment items ------------------------------------------------------------------------

const Option = z.object({ id: Id, text: z.string().min(1) });
export type Option = z.infer<typeof Option>;

const ItemBase = z.object({
  id: Id,
  stem: z.string().min(1),
  scenario: z.string().optional(), // shown above the stem for scenario-based items
  explanation: z.string().min(1),
  learningObjectives: z.array(z.string()).min(1),
  kLevel: KLevel,
  difficulty: Difficulty,
  pool: z.enum(["practice", "exam"]), // exam items are kept apart to limit memorization
  sourceRefs: z.array(SourceRef).min(1),
  verification: Verification,
});

const distractors = z.record(z.string(), z.string().min(1));

export const SingleChoiceItem = ItemBase.extend({
  format: z.literal("single-choice"),
  options: z.array(Option).min(2),
  correct: Id,
  distractorExplanations: distractors,
});
export const MultipleSelectItem = ItemBase.extend({
  format: z.literal("multiple-select"),
  options: z.array(Option).min(3),
  correct: z.array(Id).min(2),
  distractorExplanations: distractors,
});
export const TrueFalseItem = ItemBase.extend({
  format: z.literal("true-false"),
  correct: z.boolean(),
});
export const MatchingItem = ItemBase.extend({
  format: z.literal("matching"),
  prompts: z.array(Option).min(2),
  choices: z.array(Option).min(2),
  correct: z.record(Id, Id), // prompt id -> choice id
});
export const OrderingItem = ItemBase.extend({
  format: z.literal("ordering"),
  items: z.array(Option).min(2),
  correct: z.array(Id).min(2), // ids in the correct order; items are shuffled for display
});
export const NumericItem = ItemBase.extend({
  format: z.literal("numeric"),
  correct: z.number(),
  tolerance: z.number().nonnegative().default(0),
  unit: z.string().optional(),
});

export const AssessmentItem = z.discriminatedUnion("format", [
  SingleChoiceItem,
  MultipleSelectItem,
  TrueFalseItem,
  MatchingItem,
  OrderingItem,
  NumericItem,
]);
export type AssessmentItem = z.infer<typeof AssessmentItem>;
export type ItemFormat = AssessmentItem["format"];

export const ItemFile = z.object({
  schemaVersion: z.literal(CONTENT_SCHEMA_VERSION),
  items: z.array(AssessmentItem).min(1),
});

// ---- Glossary -------------------------------------------------------------------------------
// One glossary.json per package: every term a lesson lists in glossaryTerms, explained in plain
// words. Each part is short plain text (**bold** allowed). The meaning, purpose, when/where,
// how and why paraphrase the cited syllabus sections; the example is invented (an original example).

const Plain = z.string().min(1).max(400);

export const GlossaryTerm = z.object({
  id: Id,
  term: z.string().min(1), // as the syllabus writes it, lower case unless a proper noun
  aliases: z.array(z.string().min(1)).default([]), // other ways the app writes it, e.g. "QA"
  simple: Plain, // what it is, as you'd explain it to a friend outside software
  // Only the parts that say something real about this word; leave the rest out.
  purpose: Plain.optional(), // what it is for
  whenWhere: Plain.optional(), // when and where it comes up in testing work
  how: Plain.optional(), // how it is done or used
  why: Plain.optional(), // why it matters
  sourceRefs: z.array(SourceRef).min(1),
  verification: Verification,
}).strict(); // an unknown or retired field (such as the old `example`) is an error, not silently dropped
export type GlossaryTerm = z.infer<typeof GlossaryTerm>;

export const GlossaryFile = z.object({
  schemaVersion: z.literal(CONTENT_SCHEMA_VERSION),
  syllabus: Id,
  syllabusVersion: z.string(),
  terms: z.array(GlossaryTerm).min(1),
});

/** A loaded, cross-checked syllabus content package. */
export interface ContentPackage {
  syllabus: Syllabus;
  lessons: Lesson[];
  items: AssessmentItem[];
  glossary: GlossaryTerm[];
}

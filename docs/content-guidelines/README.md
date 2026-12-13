# Content guidelines

How lessons and questions are written, checked and corrected. The schema is `src/schemas/content.ts`; this page covers what the schema can't check.

## Before writing

1. Run `npm run references:restore` and open the pinned syllabus (`references/istqb/<cert>/<version>/`).
2. Read the whole section, including its learning objectives and K-levels.
3. Check `coverage.json` to see what already exists for those objectives.

## Lessons

- One quest per syllabus section. Split long sections into several lessons with the same section id and distinct objective lists.
- Units: explanation, distinction, example, misconceptions, takeaways. Each unit declares its `kind`:
  - `syllabus-concept`: restates official content, paraphrased, with the section cited. Short official lists may be reproduced as extracts.
  - `original-explanation`: our own explanation of an official concept. Cite what it explains.
  - `original-example`: an invented scenario. Say so in a source-ref note. Keep numbers consistent and check every calculation.
  - `supplementary`: practical knowledge beyond the syllabus. Never test it.
- Use the syllabus's terms exactly (glossary terms go in `glossaryTerms`). Fantasy flavor belongs in names and scenarios, never in definitions.

## Glossary

- Every term a lesson lists in `glossaryTerms` needs an entry in the package's `glossary.json`; validation fails otherwise.
- `simple` is required: explain the word as you would to a parent or a friend who knows nothing about software testing, in everyday words, true to the syllabus. No examples.
- `purpose`, `whenWhere`, `how` and `why` are optional. Include one only when it tells that reader something real about this word; leave out filler and anything that repeats `simple`. Write from the cited syllabus sections, in your own words.
- Don't define a term the syllabus doesn't. Where its support is thin, write only what it supports and say so in `verification.notes`.
- `aliases` are other ways the syllabus or app writes the term (`QA`). The app matches plurals and hyphens itself.

## Questions

- The K-level must not exceed the objective's. K2 and higher objectives need items that ask for understanding (distinguish, classify, explain, apply to a scenario), not just recall.
- Every wrong option gets an explanation of why it is wrong. Distractors must be plausible and clearly wrong by the syllabus, never wrong because of wording tricks.
- `multiple-select` stems state how many to choose ("Which TWO…"). The UI enforces that number.
- Don't reuse or lightly rewrite official sample-exam questions. Write new ones. The `exam` pool stays separate from `practice` so the exam simulator doesn't recycle familiar items.
- An objective needs at least 3 practice items and at least one at its own K-level before coverage stops calling it incomplete.

## Review statuses

| Status | Meaning | Who sets it |
|---|---|---|
| `draft` | Written, not yet compared with the source | Author (human or AI) |
| `source-checked` | Every claim compared with the cited section. Calculations checked. | Author, recording `checkedBy` and `checkedOn` |
| `human-reviewed` | A person who knows the subject read it against the syllabus and agrees | Human reviewer only |
| `needs-revision` | A problem was found and not yet fixed | Anyone |

AI-written content may reach `source-checked` but never `human-reviewed`.

## Corrections

1. Players report problems in the app ("Report a problem with this content"). Reports are stored with the content revision, included in save exports, and exportable from Settings.
2. To fix something:
   - edit the JSON;
   - increase `verification.revision`;
   - set the status back to `draft` or `source-checked`;
   - say what changed in `verification.notes`.
3. Run `npm run content:coverage`, then `npm run check`.
4. Record source gaps or ambiguities in the content's `verification.notes`. Never resolve them by guessing.

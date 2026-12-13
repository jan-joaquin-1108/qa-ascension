# 0001: Educational content as validated, versioned JSON packages

Status: accepted (2026-12-13)

## Context

The app must cover eight syllabi with separate versions, trace every question to an official learning objective, and grow without changing the engine for each syllabus.

## Decision

Each syllabus version is a directory under `content/` holding JSON validated by Zod schemas (`src/schemas/content.ts`), plus deterministic integrity checks (`src/content/validate.ts`): unique ids, valid answer keys, explanations for every wrong option, existing objective references, K-level limits, source documents that exist in the reference manifest, and a source checksum that matches it. A generated `coverage.json` per package records each objective's status, and CI-style checks fail when it is stale.

## Consequences

- A new syllabus is a new package. A syllabus revision is a new version directory, so versions never mix.
- Content diffs are reviewable in git.
- The checks prove structure and traceability only. Accuracy needs the review statuses (`draft`, `source-checked`, `human-reviewed`, `needs-revision`), and coverage counts an objective complete only when all its content is human-reviewed.
- Lesson bodies use a deliberately tiny markup (paragraphs, bullet lists, `**term**`) instead of Markdown or HTML: no parser dependency and no injection risk.

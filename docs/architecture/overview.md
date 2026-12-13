# Architecture overview

QA Ascension is a static, client-side PWA. It has no backend, no accounts and no runtime AI calls. Everything a player does is stored in IndexedDB in their own browser.

```text
content/*.json ──(build: validate)──► bundled content ─► Learning engine ─┐
references/istqb/manifest.json ──────► validation only                    ├─► React UI ─► player
                                         Game engine (XP, rewards) ───────┤
                                         Persistence (Dexie/IndexedDB) ◄──┘
```

## Layers

| Layer | Code | Responsibility | Depends on |
|---|---|---|---|
| Educational content | `content/`, `src/schemas/content.ts`, `src/content/` | Syllabus metadata, chapters, objectives, lessons, items, exam spec, verification status, coverage | Zod |
| Learning engine | `src/learning/` | Answer evaluation, quest sessions, mastery | Content types only |
| Game engine | `src/game/` | XP, levels, achievements, cosmetics, campaign catalog | Nothing |
| Persistence | `src/persistence/`, `src/schemas/save.ts` | Player, attempts, content flags, save export/import, migrations | Dexie, Zod |
| Presentation | `src/app/`, `src/features/`, `src/components/`, `src/styles/` | Screens, navigation, accessibility, styling | All of the above |

The learning and game engines are plain TypeScript with no React, so they are tested directly.

## Content packages

A syllabus is a package under `content/<syllabus>/<version>/`. Adding a syllabus means adding a package. The engine and UI pick it up automatically:

- `syllabus.json`: id, version, campaign theme, source document and SHA-256, chapters and sections, every learning objective with its K-level, and the exam spec.
- `lessons/*.json`: one quest per syllabus section, made of units, with challenge item ids.
- `questions/*.json`: assessment items in one of six formats.
- `coverage.json`: generated. Status of every objective (missing, incomplete, unverified, complete).

Validation runs in three places:
- in `npm run content:validate`, which `build` runs first;
- in Vitest (`tests/content.test.ts`, including deliberately broken copies);
- at app start, where a package that fails is left out and reported, never half-shown.

The source SHA-256 in `syllabus.json` must match the reference manifest, so content can't silently drift onto a different PDF.

## Data flow during a quest

1. `ChallengeScreen` starts a `QuestSession` from the lesson's challenge list.
2. Each answer goes through `evaluate()`, which is all-or-nothing like the ISTQB exams. `store.recordAnswer` then writes an `Attempt` and the XP to IndexedDB straight away (auto-save).
3. A question missed on its first try is asked once more at the end of the quest.
4. On finish, `store.completeQuest` records the lesson, awards quest XP and checks achievements.
5. Mastery is never stored. `objectiveMastery()` derives it from the attempt history whenever it's shown, so changing the algorithm needs no data migration.

## Persistence

Dexie database `qa-ascension`, version 1:
- `player`: one row holding profile, XP, rewards, lesson records and settings.
- `attempts`: every answer.
- `flags`: content problem reports.

Save files (`qa-ascension-save`, `saveVersion` 1) hold all three and are validated with Zod on import. `parseSave` runs migrations step by step and refuses files from newer app versions. Import replaces local data in one transaction, after the player confirms.

## Routing and hosting

A hash router (`#/campaign/ctfl`) works on any static host without rewrite rules. `BASE_PATH=/qa-ascension/ npm run build` produces a GitHub Pages build. The service worker (vite-plugin-pwa, `autoUpdate`) precaches the app shell, so it works offline after the first visit.

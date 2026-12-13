# PAGSUBOK

*Pagsubok* is Tagalog for "test, trial". Written in capitals on screen. (The repository, web
address and stored-data ids keep the earlier working name, `qa-ascension`.)

A fantasy-themed learning game for the ISTQB® software-testing syllabi. It's a personal study aid: learn a topic in a few minutes, answer challenges with real explanations, earn experience and cosmetic rewards, and track mastery of each official learning objective.

The app is client-side and offline-capable (PWA). Progress stays in your browser, with no accounts and no backend.

**Play it:** https://jan-joaquin-1108.github.io/qa-ascension/ (on iPhone: Safari, then Share, then Add to Home Screen)

> Not affiliated with or endorsed by ISTQB®. Progress in this game is not a certification and does not guarantee an exam result.

## Status

Phase 1 vertical slice:

| Area | State |
|---|---|
| CTFL v4.0.1 | Structure complete (6 chapters, 22 sections, 64 learning objectives with K-levels, exam totals). **Chapter 1 playable: 6 quests, 54 challenges, all 14 objectives.** §1.1 is human-reviewed; §1.2–1.5 are source-checked and awaiting human review. Chapters 2–6 (50 objectives) have no content yet. |
| Other 7 syllabi | References acquired and validated. Campaigns shown as "not yet built". |
| Gameplay | Profile, campaigns, campaign map, lessons, challenges in 6 formats (single, multiple, true/false, matching, ordering, numeric), feedback with distractor explanations, second chances, XP and levels, 2 achievements, titles, cosmetics, per-objective mastery, content problem reports |
| Saving | Automatic (IndexedDB), save export and import with validation, reset with confirmation |
| Not yet | Spaced repetition, diagnostics, boss battles, codex, exam simulator (Phase 2) |

See `references/istqb/manifest.json` for source versions and `content/ctfl/v4.0.1/coverage.json` for exact coverage.

## Getting started

Requires Node 22.18 or later.

```sh
git clone git@github.com:jan-joaquin-1108/qa-ascension.git
cd qa-ascension
npm install
npm run references:restore   # official ISTQB PDFs, needed only to write or check content
npm run dev                  # http://localhost:5173
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Validate content, type-check, and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run check` | Content validation, type check, unit/integration/component tests, build |
| `npm test` | Vitest suite |
| `npm run test:e2e` | Build, serve and run Cypress: the player journey, accessibility and layout audits, and offline/install checks (`-- --no-build` reuses `dist/`) |
| `npm run content:validate` | Content schema, integrity, traceability and coverage freshness |
| `npm run content:coverage` | Regenerate coverage matrices after editing content |
| `npm run references:restore` / `:verify` / `:check-updates` | Manage the pinned ISTQB documents ([details](references/istqb/README.md)) |

Every push to `main` runs all checks in GitHub Actions (`.github/workflows/deploy.yml`) and publishes to GitHub Pages only if they all pass. To build for a sub-path yourself: `BASE_PATH=/qa-ascension/ npm run build`.

Your progress is tied to the site's address. If the app ever moves, export your save first and import it on the new site.

## Quality checks

- **Accessibility:** axe-core (WCAG 2.2 AA plus best practices) runs on every screen and every challenge state.
- **Layout:** each screen is checked for sideways scrolling and for touch targets under 44×44 px. Checked sizes:
  - iPhone 15 portrait (393×852) and landscape (852×393)
  - a 320px small phone
  - desktop (1280×900)
- **Offline:** after a first visit, the test shuts the server down, then reloads, navigates, answers and saves through the service worker alone.
- **Installable:** the web manifest, icons (including the iOS home-screen icon) and the iPhone viewport settings are checked.

On iPhone, open the site in Safari, tap Share, then Add to Home Screen. The app then opens full screen and keeps working offline.

## Using the app

1. **Begin your journey:** choose a name and a crest.
2. **Campaigns:** open the Realm of Foundations (CTFL).
3. **Map:** each chapter is an area and each section a quest. Uncharted sections have no content yet.
4. **Quest:** read the lesson units. Each one is labelled as a syllabus concept, explanation or original example, with its source section. You can skip straight to the challenge.
5. **Challenge:** every answer gets an explanation. A question you miss comes back once at the end.
6. **Profile:** level, titles, cosmetics, achievements, and mastery per learning objective.
7. **Settings:** animations, save export and import, content reports, reset.

## Documentation

- [AGENTS.md](AGENTS.md): working rules for contributors and AI agents
- [Architecture](docs/architecture/overview.md) and [decisions](docs/decisions/)
- [Learning and progression model](docs/product/learning-and-progression.md): XP, mastery algorithm and its limits
- [Content guidelines](docs/content-guidelines/README.md): writing, review statuses, corrections
- [ISTQB references](references/istqb/README.md): versions, gaps, copyright

## Reference documents and copyright

Content is built from official ISTQB documents pinned in [`references/istqb/manifest.json`](references/istqb/manifest.json). The PDFs are © ISTQB and are not committed; `npm run references:restore` downloads them from istqb.org and checks each one's SHA-256. Lessons and questions are original and cite the syllabus sections they draw on. Official sample exam questions are never reused.

## Licence

The code is under the [MIT License](LICENSE). The display font, [Rokkitt](https://github.com/googlefonts/RokkittFont), is under the SIL Open Font License 1.1 and is bundled from the `@fontsource-variable/rokkitt` package. Character and icon art and the sound effects are by [Kenney](https://www.kenney.nl) (Shape Characters, Board Game Icons, Interface Sounds, Music Jingles, Retro Sounds, Digital Audio, Foley Sounds and Impact Sounds; all CC0 1.0); `scripts/import-kenney-art.mjs` re-imports them from a local copy of the Kenney All-in-1 pack. The app icon is the owner's JM mark, used as a placeholder; it is not covered by the MIT License, and `scripts/generate-icons.mjs` builds the icons from `assets/jm-mark.png`. ISTQB-derived material is excluded and stays under ISTQB's terms, as the licence file explains. This covers syllabus names, section titles, learning objectives and paraphrased syllabus content, mainly under `content/`.

# AGENTS.md

Instructions for AI agents and contributors working on PAGSUBOK (Tagalog for "test, trial"). Read this first.

The name is shown in capitals through the `AppName` component in `src/components/ui.tsx` (CSS
capitals and tracking, so screen readers say the word); write it as "PAGSUBOK" only where CSS
can't reach (page title, web app manifest). Ids keep the earlier name `qa-ascension`: the
repository and web address, the IndexedDB database, localStorage and sessionStorage keys, the
save-file format and the manifest `id`. Never rename those; it would orphan players' progress.

## What this is

A personal, offline-first learning game for ISTQB® syllabi: React + TypeScript + Vite, data in IndexedDB, content as JSON. Priorities, in order: educational accuracy, syllabus coverage, retention, enjoyment, ease of use, maintainability, visual polish, gameplay complexity. Never trade accuracy for fun.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run check` | Content validation, type check, unit tests, production build. Run before every commit. |
| `npm test` | Vitest unit, integration and component tests |
| `npm run test:e2e` | Builds, serves the build, and runs Cypress: journey, accessibility/layout audits (iPhone 15, 320px, desktop), offline (`-- --no-build` to reuse `dist/`) |
| `npm run content:validate` | Schema, integrity and traceability checks; fails if `coverage.json` is stale |
| `npm run content:coverage` | Regenerate each package's `coverage.json` after content changes |
| `npm run references:restore` | Download the pinned ISTQB PDFs (git-ignored) |

Node 22.18 or later (scripts use Node's built-in TypeScript type stripping).

## Layout

- `content/<syllabus>/<version>/`: one versioned content package per syllabus (`syllabus.json`, `lessons/`, `questions/`, generated `coverage.json`).
- `references/istqb/`: pinned official documents. `manifest.json` is tracked; the PDFs are not.
- `src/schemas/`: Zod schemas for content and save files (the contracts).
- `src/content/`: package validation, coverage matrix, loading.
- `src/learning/`: answer evaluation, mastery, quest sessions. No React.
- `src/game/`: XP, levels, achievements, cosmetics, campaign catalog. No React.
- `src/persistence/`: Dexie database, save export/import, migrations.
- `src/app/`, `src/features/`, `src/components/`: React UI (hash router, store, screens).
- `docs/`: architecture, decisions (ADRs), content guidelines, learning and progression model.

## Content rules (non-negotiable)

1. **Source first.** Syllabus-dependent content comes only from documents pinned in `references/istqb/manifest.json`. Run `npm run references:restore` and read the section before writing about it. Never rely on memory alone.
2. **Never invent** learning objectives, K-levels, section numbers, exam specifications or source references. If a source is missing, record the gap and stop that content.
3. **Original wording.** Paraphrase and cite. Short official lists and definitions may be reproduced as extracts with the source section. Never copy sample-exam questions or explanations into the app.
4. **Label every lesson unit** with its `kind` (syllabus concept, original explanation, original example, supplementary).
5. **Every item** needs an explanation, an explanation for each wrong option, learning-objective ids, a K-level no higher than its objectives, a difficulty and source references.
6. **Status honesty.** AI-written content is at most `source-checked`. Only a human reviewer sets `human-reviewed`. Coverage counts an objective as complete only when everything for it is human-reviewed.
7. Schema validation proves structure, not truth. Details: `docs/content-guidelines/`.

## Engineering rules

- Keep learning and game logic pure and out of React. Test them with Vitest.
- Game progression (XP) and knowledge mastery stay independent. XP must never raise mastery.
- Persisted shapes are versioned. Changing one needs a new Dexie version and a save-file migration (`src/persistence/save.ts`). Never lose player progress.
- Add dependencies only when native code is clearly worse (see `docs/decisions/0002-minimal-dependencies.md`).
- Accessibility is required: keyboard use, visible focus, contrast, reduced motion, 44px touch targets, and a usable game without audio, animation or art. `cypress/e2e/accessibility.cy.ts` enforces axe, overflow and touch-target checks on every screen; a new screen or state gets added there.
- Styling lives in `src/components/ui.tsx` and the colour roles in `src/styles/index.css`, defined once for the light theme and once for dark. Screens use shared components and role colours, never raw hex values. Every text role (`ink`, `ink-soft`, `ink-muted`, `accent-ink`, `reward-ink`, `success`, `danger`) passes 4.5:1 on every surface (`surround`, `panel`, `inset`, `raised`) in both themes; fills pair with their `on-*` text colour. The palette is near-monochrome (after panko.dk): neutral greys for surfaces; `ink` (charcoal) for text, the main button, selection outlines, progress bars, links and focus; other buttons are grey (`raised`) and turn charcoal on hover. The only warm colour is `reward` (pale peach) for XP, levels and achievements; `success`/`danger` only for right and wrong. Glossary words are the one exception: muted slate blue text (`term`), with no underline. Do not add a bright accent colour. Do not use Tailwind's `ring-inset`: the `inset` colour role shares its name and silently recolours the ring. Never colour alone: pair it with a label or icon. Reasons: `docs/decisions/0004-readable-colour-themes.md`.
- Art: characters and icons come from Kenney (CC0) through `scripts/import-kenney-art.mjs`; never edit the generated `src/components/kenney-icons.ts` by hand. Avatars are layered from Shape Characters parts in `src/components/Avatar.tsx`. Hands: all six from the pack, by the rules and pose table in `src/components/Avatar.tsx`: a hand at rest is the closed hand flipped upside down (hanging at its side, knuckles down), open hands are always a gesture; palm-side hands (rock, thumb) may be raised beside the face, and flipped they can stand in as the back of a hand; back-of-hand hands (open, point, closed, peace) are angled the way a real hand shows its back, as in the pack's sample art (peace signs at the cheeks tilted inward, fists at shoulder height or low at the sides, point aimed at something beside or below, open only as a hand to the forehead or flailing in flight); two different gestures may pair up. The avatar always faces the player: no side view. Movement cues stay subtle (hands lag a little, the face leans a little). Stored crest ids and avatar parts (colour, shape, face) are part of the save format: renaming or removing one needs a save-format bump with a migration in both `src/persistence/save.ts` and `src/persistence/db.ts`.
- Motion and layout follow panko.dk's approach (our own values): the easing tokens in `src/styles/index.css` (`--ease-in` to arrive, `--ease-out` to leave, 0.8 s), slide-in panels over a blurred veil (`Drawer`), screens that rise in on their own (no View Transitions: on iPhone Safari they made screens start late and then jump), and the peeking avatar (`Avatar peek="peek" | "loop"`, and `Companion` peeking over a panel). All avatar motion updates every frame (smooth, never stepped). The player's avatar appears exactly once per screen: the header badge shows its head unless the screen shows the avatar itself (`useAvatarOnScreen` in `src/components/AvatarPresence.tsx`; full avatars and the picker call it already). The page audits check this. Full avatars and the header badge head can be pulled out and played with as a squish toy (`src/components/Toy.tsx`, physics in `src/app/toy-physics.ts`): while it is out, the avatar in its usual place is hidden (`visibility: hidden`), and after a few seconds left alone it pops back into the usual place on the current screen. Avatars capture touch (`touch-none`) so dragging them doesn't scroll the page. Everything must stop under reduced motion (`src/app/motion.ts`). One job per screen: split a screen into steps or sub-pages before it grows a second purpose. Page titles use the large display size (`PageTitle`); reading text is `text-lg`.
- Sound: short Kenney effects (CC0), converted to mono WAV in `public/sound/` by `scripts/import-kenney-art.mjs` (needs ffmpeg; change a sound in its `SOUNDS` list). Buttons and links already tap, ticking an option selects and changing a setting switches, from one listener (`src/app/ui-sounds.ts`); give an element `data-sound="back"` (or `page`, `book-open`, …) for another sound, or `data-sound="none"` when its action plays its own. Play other sounds with `play()` from `src/app/sound.ts`, only in response to something the player did, and never as the only signal: everything must still make sense with sound off. Sound is on by default and switched in Settings (saved on the device, like the theme).
- Glossary: terms from `glossary.json` are marked (blue text, the `term` colour) at their first appearance on each screen, anywhere in the app, and a tap opens a plain-language sheet (`src/components/Glossary.tsx`, matching in `src/app/glossary-match.ts`). It uses the CSS Custom Highlight API and never changes the page's text. Text inside links, buttons and form fields is never marked. Anything carrying `data-glossary="off"` switches marking off for the whole screen: the challenge does this while a question waits for its answer, so the glossary can't give answers away. Mark decorative text that shouldn't be scanned with `data-glossary-skip`. The header's "Words" button lists the screen's terms for keyboard users; the Glossary screen lists all.
- The look is original. Take general layout ideas from other games if you like, but never their palettes, ornaments, lettering, characters or art.
- iPhone is a primary target: respect safe areas (`env(safe-area-inset-*)`), keep form text at 16px or more (stops iOS zooming in), and do not rely on hover.
- Don't weaken or delete tests to get green. Don't claim a test result you didn't run.
- Never commit secrets or the reference PDFs. Don't push without the owner's approval: every push to main deploys to the public site.

# Learning and progression model

Two independent systems:
- **Game progression** measures engagement and is the fun layer.
- **Knowledge mastery** measures demonstrated understanding of official learning objectives.

A high level never implies high mastery. Rewards never unlock or skip learning content.

## Game progression (`src/game/progression.ts`)

| Event | XP |
|---|---|
| First correct answer ever to an item, on the first try | 10 |
| First correct answer ever to an item, on a retry | 5 |
| Correct answer to an item already answered correctly before | 1 |
| Wrong answer | 0 |
| Completing a quest for the first time | 50 |
| Replaying a completed quest | 10 |

Because repeats earn almost nothing, replaying one quest is not a grind route.

- **Levels:** reaching level *n* takes 50·n·(n−1) XP in total (0, 100, 300, 600, 1000, …). The first CTFL quest is worth up to 130 XP, so it reaches level 2.
- **Achievements:** "The Journey Begins" for the first completed quest, and "Clear Sight" for a quest with every first answer correct. Each unlocks a title and a cosmetic item.
- **Cosmetics** are purely visual: four starting crests, plus unlockable items shown on the profile.

There are no lives, energy, streaks, timers or penalties for time away.

## Knowledge mastery (`src/learning/mastery.ts`)

Mastery is computed per learning objective from the attempt history:

1. **Evidence:** each distinct item's most recent first try. Retries after seeing feedback don't count. Hint-assisted answers count as not correct (no hints exist yet). Only the 10 most recent distinct items count, so old evidence fades.
2. **Score:** the share of evidence items answered correctly.
3. **Levels:**
   - **Not started:** no attempts.
   - **Learning:** anything below proficient.
   - **Proficient:** at least 3 distinct items, a score of at least 80%, and at least one correct item at or above the objective's K-level.
   - **Mastered:** proficient, plus a correct first try at least 3 days after first meeting the objective (delayed recall).

**Limitations:**
- These are heuristics, not a validated psychometric model and not a prediction of exam results.
- Item difficulty and question quality are not weighted.
- With few items per objective (currently 4), the evidence is thin.
- K3 and K4 objectives will need scenario and calculation items before "proficient" means much for them.

## Quest flow

1. Read the lesson. Units can be skipped, and the challenge can be taken straight away.
2. Answer the challenge items. Any item missed on the first try comes back once at the end.
3. Each answer gets immediate feedback: why the correct answer is right, why the chosen wrong option is wrong, and the objective, K-level and syllabus section.
4. Rewards, then a mastery update.

## Planned (not implemented yet)

These items are not built yet. The roadmap phase that adds each one is in brackets.

- Spaced-repetition review queue (Phase 2). Mastery already keeps the per-item history it needs.
- Diagnostic assessments (Phase 2): a short pre-test that recommends where to start.
- Chapter boss battles (Phase 2): mixed items across a chapter.
- Exam simulator (Phase 2): needs the per-objective question distribution from the exam structure tables. CTFL's total spec (40 questions, 26 to pass, 60 minutes) is already in `syllabus.json`.

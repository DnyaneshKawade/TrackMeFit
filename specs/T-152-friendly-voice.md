# T-152: Friendly voice

Status: built
Task: [T-152](../tasks/TASKS.md)

## Problem
Wins sounded like reports ("New record: heaviest weight."). Bad weeks
sounded like problems, and stalls had no hopeful next step. People who feel
judged stop logging. The full before-and-after list is in the wording check
(`reviews/wording-check.md` in the project files, 22 Oct 2026).

## Acceptance criteria
1. Given a new record or a reached goal, the text leads with the win
   ("New record! Your heaviest ever.", "You reached your goal: X! Ready for a new one?").
2. Given weight that is not moving yet, the note says this is normal and
   gives the next step, for every goal.
3. Given a weaker workout, a hard weight or a break, the reason says it is
   normal or welcomes them back, and still says what changes and why.
4. Given empty screens (no workout today, no records, no food stats), the
   text gives a hopeful first step.
5. Given setup, the plan screen says "Your plan, made for you", the button
   says "Start my plan", and goal dates say "you reach", not "you'd reach".
6. Any text has at most one "!" and one emoji.
7. No text uses fear, guilt or fake hurry.

## Rules and reasons
Every engine still gives its plain reason. Only the tone changes: win first,
"normal" then the next step, "we" for the plan and "you" for wins. Error
messages stay as they are. Editing targets later keeps "Use these targets".

## Data and privacy
No data changes.

## Edge cases
- The record note in a workout already shows 🏆, so record text has no emoji.
- Coach views keep their own wording.

## Out of scope
Using the person's name more, and the goal line on Progress (T-148 covers
wins). Moving Today messages into one place is a separate idea.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/engine/strength.test.ts`, `src/engine/assisted.test.ts`, `src/engine/goal.test.ts`, `src/training/Records.test.tsx`, `src/training/exerciseGoals.test.tsx` |
| 2 | `src/progress/progress.test.ts`, `src/progress/Progress.test.tsx` |
| 3 | `src/training/training.test.ts`, `src/engine/repsLeft.test.ts`, `src/engine/afterBreak.test.ts`, `src/engine/plateau.test.ts`, `src/training/Workouts.test.tsx` |
| 4 | `src/training/deleteWorkout.test.tsx`, `src/training/Records.test.tsx`, `src/engine/dietStats.test.ts`, `src/training/skipDay.test.tsx` |
| 5 | `src/profile/Onboarding.test.tsx`, `src/profile/profile.test.ts`, `src/App.test.tsx` |
| 6 | `src/words.test.ts` (test 4) |
| 7 | `src/words.test.ts` (test 5) |

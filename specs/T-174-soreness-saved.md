# T-174: Show what a soreness answer does

Status: built
Task: [T-174](../tasks/TASKS.md)

## Problem
After tapping a "How did your chest heal?" answer, the question just went away.
Nothing else changed, so people thought the answer did nothing.

## Acceptance criteria
1. Given the soreness question, when an answer is tapped, then a short note shows in its place. It says what was saved and what it means for next week.
2. Given "Still sore", then that muscle's first exercise today has one set less. The note says so, and says next week's sets won't go up.

## Rules and reasons
- The answer also sets next week's sets (T-082g). The note says what it means in plain words.
- Still sore: one set less today, only on that muscle's first exercise, and never below one set. Doing less on a sore day helps it heal (DK, 26 Oct).
- Other answers leave today as planned.
- The note stays on the muscle's first exercise for the rest of the workout.

## Data and privacy
- No new tables or columns.

## Edge cases
- If saving fails, the note still shows. A missed answer only means sets stay the same next week.

## Out of scope
- Changing an answer after it is tapped.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/training/sorenessTiming.test.tsx` |

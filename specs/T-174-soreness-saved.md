# T-174: Show what a soreness answer does

Status: built
Task: [T-174](../tasks/TASKS.md)

## Problem
After tapping a "How did your chest heal?" answer, the question just went away.
Nothing else changed, so people thought the answer did nothing.

## Acceptance criteria
1. Given the soreness question, when an answer is tapped, then a short note shows in its place. It says what was saved and what it means for next week.
2. Given "Still sore", then today's sets stay as planned. The note gives a tip to stop one set early if the sets feel weak, and says next week's sets won't go up.

## Rules and reasons
- The answer also sets next week's sets (T-082g). The note says what it means in plain words.
- Today's sets never change. Soreness is a weak sign of recovery, and training a bit sore does not slow growth. How today's sets go is the better sign, and the engine already reads it. RP also uses soreness only for later workouts.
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

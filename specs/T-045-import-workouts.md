# T-045: Bring in workouts from another app

Status: built
Task: [T-045](../tasks/TASKS.md)

## Problem
People who switch from Strong, Hevy or FitNotes lose years of workouts. Without them, records, progress and next-set suggestions start from zero.

## Acceptance criteria
1. Given a CSV export from Strong, Hevy or FitNotes, when it is picked, then the app tells which app wrote it, or says it can't read the file.
2. Given a file, when it is read, then each set keeps its weight (in kg), reps, reps left (from RPE), warm-up, drop and failure tags, time, distance and note. Strong's rest-timer and note rows are not sets.
3. Given exercise names, when they are matched, then the same words in any order match our exercise, and equipment must agree.
4. Given a name we don't have, when it is shown, then it becomes the person's own exercise with a guessed main muscle they can change.
5. Given a day that already has a workout here, when workouts are brought in, then that day is left out, so the same file twice adds nothing. Sets that look wrong (over 600 kg, over 100 reps, or empty) are left out and counted.
6. Given the workouts to save, when they are saved, then each workout and its sets fit the tables' rules, in a few big writes, not one per set.

## Rules and reasons
- "1 day has a workout here already. We will leave it out." Keeps old logs as they are.
- "2 sets look wrong, so we will leave them out." A 900 kg bench is a typo.
- Strong's file doesn't name its unit, so the person picks kg or lb.
- RPE 6 to 10 becomes 4 to 0 reps left. Other RPE values are dropped.
- A timed set has no weight, reps or tag, like a set logged here. A set with reps keeps its reps and drops the time.
- Each workout's note says where it came from: "From Strong: Push Day".

## Data and privacy
- No migration. Writes `workout_sessions` (id, performed_on, note), `set_logs` and `custom_exercises`, all under the person's own row rules.
- Workout ids are made on the phone, so sets can name their workout without reading back.
- Writes go in pages of 500 workouts and 1,000 sets. If one fails, the workouts saved so far are taken back.
- Dates already used are read in pages of 500.
- The file is read on the phone and never stored.

## Edge cases
- Comma, semicolon or tab files; quoted fields with commas, quotes and new lines.
- Files over 20 MB are refused.
- Offline: the button says it needs a connection when the store can't bring workouts in; a failed save shows "Couldn’t bring them in."
- No own-exercise store: unknown names can't be made, so their sets are left out and counted.

## Out of scope
- Exporting our own data as CSV or JSON, and body data import (T-045b). "Download my data" already gives a full copy.
- Other apps' files beyond these three.

## Tests
| Criterion | Test file |
|---|---|
| 1–5 | `src/training/importWorkouts.test.ts` |
| 4, 5 | `src/training/importScreen.test.tsx` |
| 6 | `src/db/importWorkouts.test.ts` |

# T-186: Empty workouts don't count, and browser tests for units and weight import

Status: built
Task: [T-186](../tasks/TASKS.md)

## Problem
Tapping "Empty workout" saves a workout at once. Closing it with nothing logged kept it.
It then counted in "Since you started", milestone wins and the calendar.
Gym units and bringing in weights had no browser test.

## Acceptance criteria
1. Given an empty workout with no sets and no note, when the person taps Done, then the workout is removed.
2. Given an empty workout with a note, when the person taps Done, then it is kept.
3. Given a plan day with no sets, when the person taps Done, then it is kept, so its exercise order stays.
4. Given gym weights in lb, when a set is logged, then it shows in lb, and in kg after switching back.
5. Given a weight table from another app, when it is brought in, then new days are added and bad rows are left out.

## Rules and reasons
- Only empty workouts are dropped. A plan day keeps its order and removed exercises for later.
- The note is read from the store before dropping, since the note box saves on its own.

## Data and privacy
- No database change.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/training/Workouts.test.tsx` |
| 3 | `src/training/dragOrder.test.tsx`, `src/training/removeExercise.test.tsx` (existing) |
| 1, 4, 5 | `e2e/app.e2e.ts` |

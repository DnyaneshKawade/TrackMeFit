# T-176: When was this muscle last trained?

Status: built
Task: [T-176](../tasks/TASKS.md)

## Problem
When adding an extra exercise, people can't see which muscles are rested.
Fitbod shows how recovered each muscle is. We had nothing like it.

## Acceptance criteria
1. Days since each main muscle's latest workout before today, leaving out skipped workouts.
2. The hint is in plain words: yesterday may still be tired, 3 or more days should be rested, none in 14 days is well rested.
3. Given the exercise list in a workout, when a muscle chip is picked, then the hint for that muscle shows.

## Rules and reasons
- Only a hint. It never changes the plan or the sets.
- Reads 14 days of workout summaries, once, when the list opens.
- Only the main muscle of each exercise counts, as for weekly sets.

## Data and privacy
- No new tables or columns. Uses the workout summaries already read for the calendar.

## Edge cases
- Offline or a failed read: no hint shows; the list works as before.
- A past workout opened from history shows no hint.

## Out of scope
- Picking muscles for a workout by how rested they are.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/engine/lastTrained.test.ts` |
| 3 | `src/training/lastTrained.test.tsx` |

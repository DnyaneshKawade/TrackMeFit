# T-197: The light week ends, and you can skip it

Status: built
Task: [T-197](../tasks/TASKS.md)

## Problem
Bug found by DK. After the hard weeks, the plan showed "Light week". DK did not want one and logged regular sets. The light week never went away, and there was no way to skip it on the plan or in the workout.

Cause: the week is counted from workouts done (T-107). Every week past the hard weeks counted as the light week, so it never ended. The only way out was "Start next block" on the Block page.

## Acceptance criteria
1. Given a block with 4 hard weeks, when a light week of workouts is done, then the next block starts at week 1.
2. Given a plan in its light week, when the person logs its workouts (light or regular), then the plan shows week 1 after.
3. Given a plan in its light week, when the person taps "Skip the light week", then the next block starts at week 1 today.
4. Given a plan in a hard week, then no skip button shows.

## Rules and reasons
- The light week lasts one week of workouts. Then week 1 starts again.
- "Skip the light week" shows on the plan card and in today's workout: "Feel fresh? Skip it and start week 1 today."

## Data and privacy
- No new tables or columns. Skipping sets `block_started_on` to today, as "Start next block" does.

## Edge cases
- A light week started early ("Light week now") still ends on its date.
- Offline, the week falls back to dates and wraps the same way.
- Past workouts don't show the skip link.

## Out of scope
- Guessing from heavy sets that the person skipped the light week.

## Tests
| Criterion | Test file |
|---|---|
| 1–4 | `src/training/lightWeekEnds.test.tsx` |

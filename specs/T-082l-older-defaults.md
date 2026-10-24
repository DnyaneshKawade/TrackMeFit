# T-082l: 60-and-over defaults, rep ranges and rest

Status: built
Task: [T-082l](../tasks/TASKS.md)

## Problem
People 60 and over need more recovery and should not take big lifts to failure (NSCA, Fragala 2019).
Rep ranges and rest times were the same for every exercise type.

## Acceptance criteria
1. From 60, the starter plan has at most 3 days, 8-12 reps on big lifts, beginner-size first sets, and a balance or carry tip.
2. From 60, big lifts keep 2 or more reps left, even in the last hard week. One-joint moves are unchanged.
3. Starter rep ranges: big lifts 6-10, other compounds 8-12, one-joint moves 10-15, calves, forearms and abs 10-20.
4. Rest: squats and deadlifts 3 minutes, other compounds 2:30, one-joint moves 1:30. Add 30 s after a set to failure, and on compounds from 60. The person's own rest time wins.
5. In a workout, a 64-year-old sees "Stop each set about 2 reps short of failure." on squats in the last hard week.
6. The plan editor notes "Above 30 reps, sets take long and add little." It does not block saving.

## Rules and reasons
- Age comes from the profile birth date. With no birth date, the usual defaults apply.
- Beginners also do big lifts at 8-12 reps, as before.
- Reasons shown in the starter plan: "This plan has 3 workouts a week. At 60 and over, rest days help you recover." and "At 60 and over, big lifts use 8 to 12 reps. Stop them at least 2 reps short of failure."

## Data and privacy
No new data. The birth date is already in the profile; it stays on the device for this.

## Edge cases
- Turning 60 during a block: the new aim starts the next day.
- A coach's plan keeps its own rep ranges; only the reps-left aim and rest change.

## Out of scope
Balance and carry exercises in the library. The plan only suggests one.

## Tests
| Criterion | Test file |
|---|---|
| 1–4 | `src/training/olderDefaults.test.ts` |
| 5–6 | `src/training/olderDefaults.test.tsx` |

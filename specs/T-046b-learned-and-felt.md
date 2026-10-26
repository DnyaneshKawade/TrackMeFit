# T-046b: Each person's own set numbers, and "didn't feel it"

Status: built
Task: [T-046](../tasks/TASKS.md)

## Problem
The week review uses the same set numbers for everyone. Some people grow on fewer sets, and some get weaker before the usual top. An exercise someone doesn't feel in the right muscle also stays in the plan.

## Acceptance criteria
1. Given fewer than 8 weeks of workouts, when the review runs, then the usual numbers apply.
2. Given a muscle that got weaker two weeks in a row after the same sets, twice, when the review runs, then its top becomes that number of sets.
3. Given any learned number, when it is set, then it stays within 30% of the usual one, and the top stays 4 or more above the lowest.
4. Given a muscle that grew on few sets three or more times, when the review runs, then its lowest comes down to that number.
5. Given workouts, when weeks are read, then each week has its hard sets (warm-ups and drop sets left out) and whether the main lifts got stronger.
6. Given the after-workout questions, when the person ticks "Didn't feel … in my …", then that exercise is saved. The question is optional.
7. Given an exercise not felt, when the review runs, then it suggests a similar exercise with its reason, and sets don't change for it. Something that hurt keeps its own swap.
8. Given learned numbers, when the review decides sets, then it uses them in place of the usual ones.
9. Given the database, when answers are saved, then the exercises not felt are kept, empty by default, at most 20.

## Rules and reasons
- "Your chest got weaker twice after about 16 sets a week. So your top is now 16."
- "Your chest grew on just 8 sets a week. So your lowest is now 8."
- "You didn’t feel Bench press in your chest. So try Dumbbell bench press."
- Signs must show twice for the top and three times for the lowest. Both are cautious picks (inferred), in the spirit of RP's advice to learn your own numbers.
- Learned numbers show in the review under each muscle, so the person sees why.

## Data and privacy
- Migration `20261211000000_not_felt.sql` adds `muscle_feedback.not_felt_exercises text[]` (default empty, at most 20).
- Row-level security is unchanged. The table is already in "Download my data".
- Learned numbers are worked out each time from six months of workouts, read once. They are not stored.

## Edge cases
- Offline or a failed read: the usual numbers apply.
- A muscle with no weighted main lift has no strength change, so nothing is learned.

## Out of scope
- Learning the numbers in between (MAV low) and the holding number (MV).

## Tests
| Criterion | Test file |
|---|---|
| 1–5 | `src/engine/learnedLandmarks.test.ts` |
| 6–8 | `src/training/notFelt.test.tsx` |
| 9 | `src/db/notFelt.test.ts` |

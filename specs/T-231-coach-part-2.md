# T-231: Coach part 2: rest after poor sleep, and 30-minute workouts

Status: built
Task: [T-231](../tasks/TASKS.md)

## Problem
The weekly coach (T-230) can say "Sleep and rest first", but workouts still added sets. People short on time had no quick way to train; they skip instead.

## Acceptance criteria
1. Given the weekly coach says "Sleep and rest first", when the after-workout review runs, then no sets are added (cuts and swaps still happen), and it says "Your sleep was poor, so sets stay the same this week."
2. Given a planned workout, when the person taps "Only 30 minutes today", then the first exercises stay at 2 sets each (fewer if planned fewer), up to 12 sets, and the rest wait for next time, with a note saying how many.
3. Given the short workout, when they tap "Full workout", then the plan comes back.
4. One exercise always stays. The button is not offered in a light week, on a past workout or with one exercise.

## Rules and reasons
- Sleep: short sleep makes training feel harder and recovery slower (Knowles 2018), so the coach adds no work that week.
- 30 minutes: about 2.5 minutes a set with rest, so 12 sets. Two hard sets keep most of the gain of more (Iversen 2021; Androulakis-Korakakis 2020). Plans put main lifts first, so plan order is kept.
- The plan and the weekly review do not change.

## Data and privacy
No new tables. The short choice is kept on the phone per workout, like "How do you feel today?".

## Out of scope
Changing rest times; picking exercises by muscle for short days.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/training/setsAfterWorkout.test.ts` (7) |
| 2, 4 | `src/engine/shortWorkout.test.ts` |
| 2, 3 | `src/training/readiness.test.tsx` (6) |

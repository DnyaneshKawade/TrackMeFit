# T-082m: How do you feel today?

Status: built
Task: [T-082m](../tasks/TASKS.md)

## Problem
Some days people come to the gym tired, after poor sleep or a long day.
The plan asked for the same sets anyway. Juggernaut AI and Dr. Muscle ask how you feel first.

## Acceptance criteria
1. Given a tired answer, then each exercise has one set less today, never below one set. Good and OK keep the plan.
2. Every answer shows a plain reason.
3. Given a workout with no sets yet, then "How do you feel today?" shows with Good, OK and Tired. Tired takes one set off each exercise and shows a note. Change brings the question back and the plan returns.
4. Given Good, then the plan stays and the note says so.
5. Given a logged set and no answer, then the question is not shown.

## Rules and reasons
- Optional: nobody has to answer, and the workout works the same without it.
- Weights stay the same. A tired day still keeps strength; it just does less.
- Not asked in the light week, which is already easy, or for a past workout.
- It only changes today. The weekly review does not read it, so one bad day never cuts next week's plan.

## Data and privacy
- Kept on the phone for the last 10 workouts, like the exercise order. No new tables or columns.

## Edge cases
- Storage off: the answer lasts until the page reloads.
- A one-set exercise stays at one set.

## Out of scope
- Using answers over many weeks to change the plan.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/engine/readiness.test.ts` |
| 3, 4, 5 | `src/training/readiness.test.tsx` |

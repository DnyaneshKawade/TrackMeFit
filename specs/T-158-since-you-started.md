# T-158: Since you started

Status: built
Task: [T-158](../tasks/TASKS.md)

## Problem
Week to week, change is small and easy to miss. Seeing the whole story so
far keeps people going. Photos show change better than the mirror, but two
photos side by side are hard to compare.

## Acceptance criteria
1. Given a few weeks of data, the story tells weight, waist and workouts
   since the first day.
2. In the first week, or with nothing to tell, there is no story.
3. When weight goes the other way, the line stays kind; other goals get a
   plain line.
4. Progress opens with the story card, above the weigh-in.
5. In the first week, there is no story card yet.
6. Compare can show one photo over the other, with a slider between the
   two dates.

## Rules and reasons
- Start: the first weigh-in or waist size. Weight compares the first
  weigh-in with the latest average, so one heavy morning doesn't spoil it.
- Changes under 0.3 kg are "steady". Waist changes under 0.5 cm are left out.
- No emoji: the card shows every day, so praise stays calm.

## Data and privacy
No data changes. Workouts are counted with the existing count.

## Edge cases
- Weight only, waist only or workouts only: only those lines show.
- Photos: the slider uses the same two dates as side by side.

## Out of scope
A share image of the story.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3 | `src/engine/story.test.ts` |
| 4, 5, 6 | `src/progress/story.test.tsx` |

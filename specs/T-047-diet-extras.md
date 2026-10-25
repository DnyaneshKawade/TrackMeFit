# T-047: Diet extras: more on training days, and ways forward when stuck

Status: built
Task: [T-047](../tasks/TASKS.md)

## Problem
Some people want more food on the days they train. When weight stops moving at the lowest safe calories, the app only lists checks and, after 8 weeks, a break. People also need to know the app won't raise calories on its own during a cut.

## Acceptance criteria
1. Given training days are picked, when a day's target shows, then training days get 10% more calories from carbs, rest days get less, and the week adds up the same.
2. Given no days, or all 7, when a target shows, then every day is the same.
3. Given a low target, when rest days are worked out, then they never go under the lowest safe calories without a coach. If there's no room, every day stays the same.
4. Given weight stuck at the lowest safe level, when the check runs, then it offers "Eat a bit more" (150 more, up to the burn) and "Stop the diet" (at the burn), each with a reason.
5. Given a cut, when the weekly check runs, then it never raises calories on its own. Only a break, or the person's own choice, does.
6. Given the targets form, when "Eat more on training days" is ticked and days are picked, then they are saved with the target.
7. Given a target with training days, when the Food tab opens, then it shows that day's target and the reason.
8. Given the stuck card, when "Stop the diet" or "Eat a bit more" is tapped, then it saves as the person's own target, so weekly steps stop. Training days are kept on every new target.
9. Given the database, when targets are saved, then 1 to 6 weekdays from 0 to 6 are kept, or none.

## Rules and reasons
- "Training day: 200 more calories, from carbs. Your week adds up the same."
- "Rest day: 150 fewer calories, from carbs. Training days get more."
- "Eat 1,650 calories a day. You lose slower, but it is easier."
- "Stop the diet. Eat 2,000 calories a day to keep your new weight."
- 10% is a common coaching pick (inferred). Only carbs move, since protein and fat needs don't change by day.
- Everything here is opt-in: nothing changes until the person picks it. Diet targets stay set by the person or coach.

## Data and privacy
- Migration `20261212000000_training_days.sql` adds `diet_targets.training_days smallint[]` (null, or 1 to 6 weekdays).
- Row-level security is unchanged. The table is already in "Download my data".

## Edge cases
- A coach's targets have no floor, as before.
- Weekly stats still compare each day with the base target. A ±10% day still counts as on target.

## Out of scope
- Training days taken from the workout plan by itself.

## Tests
| Criterion | Test file |
|---|---|
| 1–3 | `src/engine/daySplit.test.ts` |
| 4, 5 | `src/engine/stallOptions.test.ts` |
| 6–8 | `src/targets/dietExtras.test.tsx` |
| 9 | `src/db/trainingDays.test.ts` |

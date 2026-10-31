# T-144: Water tracking

Status: built
Task: [T-144](../tasks/TASKS.md)

## Problem
Many people want to count their water, and India is hot for much of the
year. It should take one tap, with a simple goal they can change.

## Acceptance criteria
1. Given glasses and a goal, the rule says "3 of 8 glasses." and how many
   litres the goal is. At the goal it says "Well done."
2. Given a kidney or heart condition, there is no goal: the card shows the
   count and asks the person to follow their doctor's advice.
3. Counts stay from 0 to 30 glasses, and goals from 4 to 16.
4. The database keeps one row a day for the person only, within those limits,
   and the row is in "Download my data".
5. A tap on "+ 1 glass" adds a glass and saves it. "−" takes one away. A new
   day starts at 0 with the latest goal.
6. "Change goal" picks 4 to 16 glasses. "Why this goal?" shows the reason.
7. With a kidney or heart condition, the card has no goal and no goal button.
8. A failed save goes back to the last count and says so.
9. The Food tab shows the card for the day on screen.

## Rules and reasons
- One glass is about 250 ml. The default goal is 8 glasses, about 2 litres.
- Reason: "8 glasses is about 2 litres. Drink a little more on hot days and
  when you train."
- Kidney or heart condition (from the health check): "You told us about a
  kidney or heart condition. Ask your doctor how much water is right for you."

## Data and privacy
- Migration `20261221000000_water.sql`: table `water_logs` (user, day,
  glasses, goal). Only the person can read and write their rows. Deleted with
  the account. In `export_my_data`, and the privacy policy lists water.
- Coaches don't see water.

## Edge cases
- Quick double taps: saves go one after another, so the last tap wins.
- Offline: the save fails, the count goes back, and the card says so.

## Out of scope
Water in ml, reminders to drink, coach view, weekly water charts.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3 | `src/engine/water.test.ts` |
| 4 | `src/db/water.test.ts` |
| 5 to 9 | `src/log/water.test.tsx` |

# T-165: Pen, copy and bin icons on every food

Status: built
Task: [T-165](../tasks/TASKS.md)

## Problem
DK (25 Oct 2026) found the meal plan day cluttered: "Change amount" and "Why this?" links on each food. Foods added by hand looked different from plan foods, with no tick box.

## Acceptance criteria
1. Given a planned food, when the pen is tapped and a new amount saved, then it is logged as eaten at that amount.
2. Given a planned food, when the copy icon and another meal are tapped, then the food is added to that meal as an extra food.
3. Given a planned food not yet eaten, when the bin is tapped, then it is hidden for today only. There is no "Why this?" link.
4. Given a food added by hand on a plan day, then it shows ticked like a plan food, with its name in italics. Unticking removes it.

## Rules and reasons
- Every food row has the same three icons: pen (amount), copy (another meal, same day) and bin.
- The bin on an eaten planned food unticks it. On a food not yet eaten, it hides it for today. "Change plan" removes a food for every day.
- Hidden foods are kept on the phone only. That keeps the plan the same for the coach and other days.
- A veg-day swap still shows its short reason under the food.

## Data and privacy
- No database change. Hidden foods are stored in the browser under `tmf.planSkip.<date>`.

## Edge cases
- Without browser storage, a hidden food comes back after a reload.
- A quick add has no amount, so it has no pen.

## Out of scope
- Removing a food from the plan for every day (that stays in "Change plan").

## Tests
| Criterion | Test file |
|---|---|
| 1-4 | `src/log/planRowIcons.test.tsx` |

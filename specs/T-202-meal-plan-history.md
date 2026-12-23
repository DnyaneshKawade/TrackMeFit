# T-202: Meal plan history

Status: built
Task: [T-202](../tasks/TASKS.md)

## Problem
DK: when the plan changes, past days should keep the plan they had, and there should be a history of past plans. Every save already keeps a new row with its time, but every day showed the newest plan.

## Acceptance criteria
1. Given a plan changed on 20 Dec, when the person opens 19 Dec, then it shows the plan in use then, says so, and has no Change plan; 20 Dec and later show the new plan.
2. Given a day before any plan, then it shows plain meals.
3. Given Change plan, when the person taps "See past plans", then each past plan shows its dates and calories; "Use this plan again" loads it into the editor, and Save keeps it.

## Rules and reasons
- A day uses the last plan saved on or before it, on the person's own clock.
- "This was your plan on this day. You changed it later."
- Using an old plan saves it as a new version, so history stays as it was.

## Data and privacy
- No database change. Reads `meal_plans` by `created_at` with the existing `(user_id, created_at desc)` index. Same privacy rules.
- History shows the 30 newest plans.

## Edge cases
- Offline or a failed read: a past day shows plain meals; the log still works.
- Deleting the meal plan still deletes every version (T-129).

## Out of scope
- Coach view of a client's past plans.

## Tests
| Criterion | Test file |
|---|---|
| 1–3 | `src/log/mealPlanHistory.test.tsx` |

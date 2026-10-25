# T-159: Plans feel made for you

Status: built
Task: [T-159](../tasks/TASKS.md)

## Problem
People value a plan more when they see their own details in it. The plans
looked the same for everyone, and nothing showed that the person was on a
path. From the screen check (`reviews/screen-check.md`, "Plan screens" and
"Journey bar").

## Acceptance criteria
1. Given a saved meal plan and a name, when the Food tab opens, then the plan
   says "Riya’s meal plan" with chips for the goal and food choice, and each
   planned food has "Why this?", which shows the engine's reason.
2. Given workout plans and a name, when the Training tab opens, then the list
   is "Riya’s plans" and each plan has chips: days, goal and place.
3. Given a journey stage, when the bar shows, then the current step is marked,
   and a tap shows why the person is at this step.
4. Given a person who finished setup, when the app opens, then the journey bar
   shows under the greeting.
5. The journey engine: Start for the first week of logging, then Learning your
   body, Steady progress once the burn is learned (T-150), and Goal when the
   average weight reaches the goal weight.

## Rules and reasons
| Step | When | Reason the person sees |
|---|---|---|
| Start | Less than 7 days since the first food log | This is your first week. Log food and weight most days. |
| Learning your body | 7 days or more, burn not learned yet | We are learning how much you burn. Keep logging food and weight. |
| Steady progress | Burn learned from 3 weeks of weight and food | We know how much you burn. Your plan fits your body now. |
| Goal | Lose or gain goal, and the average weight is at the goal weight | You reached your goal weight. Well done. |

- The average weight is used, so one light morning doesn't count as the goal.
- With no name, the plans keep "Your meal plan" and "My plans".
- "Why this?" shows on foods not eaten yet. Veg-day swaps keep showing their
  reason as before.

## Data and privacy
- No database change. The bar uses the same reads as small wins (T-148): the
  first food day, 3 weeks of food and the weigh-ins. Both share one read.
- Nothing new is stored.

## Edge cases
- The read fails: the bar stays hidden.
- The burn stops being learned because logging stopped: the bar goes back to
  "Learning your body". That is honest: learning needs logs.
- Coach and "View as": the bar is hidden while viewing someone else.

## Out of scope
"Why this?" on workout plans (saved plans don't keep the suggestion reasons;
the weekly review already gives them). Swapping foods and exercises already
exists.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3, 4 | `src/madeForYou.test.tsx` |
| 5 | `src/engine/journey.test.ts` |

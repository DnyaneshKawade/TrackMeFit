# T-054c: Browser tests for targets, the meal plan and coaches

Status: built
Task: [T-054c](../tasks/TASKS.md)

## Problem
Browser tests on daily targets and the suggested meal plan showed three wrong messages.
The protein check said "With these foods you can reach your 100 g protein."
The note below it said the picks were not enough, so the plan added hung curd.
"Get your plan" stayed unticked after someone who skipped setup made a plan.
The Snacks tick box was called "Ate all of Snack".
After T-054b, a new coach saw setup steps they are never asked to do.

## Acceptance criteria
1. Given a plan that had to add a food, when the protein check shows, then it names the added food.
2. Given one added food, when the note shows, then it says "You can swap it."
3. Given someone who skipped setup, when they save targets or a meal plan, then "Get your plan" is ticked.
4. Given a plan on the Food tab, when the Snacks tick box shows, then it is called "Ate all of Snacks".
5. Given a new account in a browser, when they set targets, take a suggested plan and tick breakfast, then breakfast calories go up.
6. Given a new coach, when First steps shows, then the setup steps are ticked, as coaches get no setup questions.

## Rules and reasons
The protein check and the note come from the same plan, so they must agree.

## Data and privacy
No new tables or columns. No migration.

## Out of scope
A coach and client linked across two accounts in one browser test.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/engine/mealPlan.test.ts` (6) |
| 3 | `src/engine/firstSteps.test.ts` ("starts at 0 of 5 when setup was skipped") |
| 4 | `src/log/TodayPlan.test.tsx` (1, 4) |
| 5 | `e2e/app.e2e.ts` ("sets daily targets, takes a suggested meal plan") |
| 6 | `e2e/app.e2e.ts` ("a coach signs up, invites a client and cancels the code") |

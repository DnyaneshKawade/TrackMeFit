# T-185: Coach plan checks name the client, and a messages browser test

Status: built
Task: [T-185](../tasks/TASKS.md)

## Problem
When a coach made or changed a client's meal plan, two checks still said "your".
"You can reach your 100 g protein" and "close to your targets" read as about the coach.
Coach and client messages had no browser test.

## Acceptance criteria
1. Given a coach suggests a plan, when the protein check shows, then it names the client.
2. Given a coach changes a plan, when the plan check shows, then it says "Asha’s target", not "your target".
3. Given the person makes their own plan, when the checks show, then they still say "your".
4. Given a client sends a message, when the coach opens the client list, then it shows "1 new message".
5. Given the coach reads and replies, when the client opens Progress, then the reply shows and their message is "Seen".

## Rules and reasons
- `buildMealPlan` takes an optional `who`; only the protein check uses it.
  Item reasons and notes still say "your", because the client reads them in the saved plan.
- `planCheck` takes an optional `who` for the same reason.
- Found and fixed: the plan editor body used a `name` that was never passed in.
  It quietly read the browser's `window.name`, which is empty. A lint rule now forbids
  the `name`, `status` and `event` globals, so this cannot happen again.
- The browser test world now shares one chat store between accounts.

## Data and privacy
- No app data changes. The harness is not part of the app build.

## Out of scope
- Item reasons for a coach-made plan ("Added because your picks…") stay as the client reads them.

## Tests
| Criterion | Test file |
|---|---|
| 1–3 | `src/engine/mealPlan.test.ts` |
| 1, 2, 4, 5 | `e2e/app.e2e.ts` |

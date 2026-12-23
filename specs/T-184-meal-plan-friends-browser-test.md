# T-184: Browser tests for coach meal plans and friends

Status: built
Task: [T-184](../tasks/TASKS.md)

## Problem
A coach making a meal plan, and friends following each other, had unit tests only.

## Acceptance criteria
1. Given a coach sets a client's targets, when the coach has a plan suggested, then the screens name the client, not "you".
2. Given the client has no weigh-in, when the coach asks for a plan, then the app asks for the client's weight.
3. Given the coach saves the plan, when the client opens Today, then the plan is there and can be ticked off.
4. Given a person types their own friend code, when they ask to follow, then the app says it is their own code.
5. Given one person asks to follow by code, when the other allows it, then the first sees the other's workouts.

## Rules and reasons
- The browser test world now has a shared friend store. A friend's workouts come from their own workout store.
- Found and fixed: the coach's plan screens said "Build my own plan", "Your weight today" and "Which protein foods do you like?".
  The coach read them as about themselves. They now name the client.

## Data and privacy
- No app data changes. The harness is not part of the app build.

## Edge cases
- Without a name (the person's own plan), the words stay as before.

## Out of scope
- The plan's protein note ("you can reach your 100 g protein") comes from the diet engine. It still says "you" for coaches.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/coach/ClientMealPlan.test.tsx` |
| 1, 3–5 | `e2e/app.e2e.ts` |

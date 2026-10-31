# T-054b: New-account fixes found by browser tests

Status: built
Task: [T-054b](../tasks/TASKS.md)

## Problem
Browser tests on a brand-new account showed three wrong messages.
A first day showed "Welcome back".
The week count gave free rest days for days before the person joined.
Skipping setup still ticked "Answer the setup questions" and "Get your plan".

## Acceptance criteria
1. Given a brand-new person who logs on day one, when Today opens, then there is no "Welcome back".
2. Given a person who started this week, when the week count shows, then days before their first day are not rest days.
3. Given a person who skipped setup, when the First steps card shows, then it starts at 0 of 5 and asks to "Weigh in once".
4. Given a new account in a browser, when they add water and weigh in, then the water count and First steps go up.

## Rules and reasons
- Used before means food on an earlier day, or food or a workout in the last 30 days before today.
- The first day is the earliest of the first food day and this week's active days. With no food yet, it is today.
- Setup counts as answered when a goal was chosen.

## Data and privacy
No new tables or columns. No migration.

## Edge cases
- If the first food day can't be read, the week count works as before.
- Someone who only logs workouts, never food, gets no free rest days before this week's first workout.

## Out of scope
Browser tests against the real database (waits on T-053).

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/engine/welcomeBack.test.ts` ("no welcome back for a brand-new person on their first day"), `e2e/app.e2e.ts` |
| 2 | `src/log/kindWeek.test.ts` (5), `e2e/app.e2e.ts` |
| 3 | `src/engine/firstSteps.test.ts` ("starts at 0 of 5 when setup was skipped") |
| 4 | `e2e/app.e2e.ts` ("a new account starts at the right place") |

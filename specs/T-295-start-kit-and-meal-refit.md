# T-295: Starting plan for new clients, and meal plans that follow new targets

Status: built
Task: [T-295](../tasks/TASKS.md)

## Why
Coaches spend 1 to 2 hours setting up each new client, and remake diet charts by hand each time targets change. The client's sign-up answers already hold what the engines need.

## What
- A new client with no targets and no workout plan gets a "Starting plan" tile on their coach page.
  It shows food targets (from the same safe rules people get for themselves), a workout plan that fits their days, place and experience, the reasons, and health notes when shared.
- Health answers that need a doctor's OK first (heart, diabetes, kidney, pregnancy, eating disorder, weight-loss medicine) are named. The coach must tick "has a doctor's OK" before Start works. Pregnancy gets no calorie targets.
- If answers are missing, the tile names them.
- "Start this plan" saves the targets, the plan and its first week. Nothing is saved without the tap.
- When a meal plan was made for other targets (50+ calories or 5+ g protein apart), the coach sees "Fit to new targets". One tap keeps the same foods and changes amounts so calories and protein land near the new targets.

## Why people come back
Trigger: a new client joins. Action: one tap. Reward: the client has a full plan the same day. Investment: the coach's tweaks build on a plan, not a blank page.

## Acceptance criteria and tests
| # | Criterion | Test |
|---|---|---|
| 1 | Safe targets and a plan from sign-up answers | src/engine/startKit.test.ts 1 |
| 2 | Doctor-first answers named; no targets in pregnancy | src/engine/startKit.test.ts 2 |
| 3 | Missing answers named, no kit | src/engine/startKit.test.ts 3 |
| 4 | Rescale keeps foods, lands near new calories and protein | src/engine/startKit.test.ts 4 |
| 5 | Small steps never zero an item | src/engine/startKit.test.ts 5 |
| 6 | One tap saves targets and plan | src/coach/startKit.test.tsx 6 |
| 7 | Doctor's OK needed before Start | src/coach/startKit.test.tsx 7 |
| 8 | Missing answers shown | src/coach/startKit.test.tsx 8 |
| 9 | Fit to new targets keeps foods | src/coach/startKit.test.tsx 9 |

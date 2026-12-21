# T-201: Copy targets from the meal plan

Status: built
Task: [T-201](../tasks/TASKS.md)

## Problem
DK: Daily targets should have a button to copy the macros from the meal plan, so the person doesn't type them by hand.

## Acceptance criteria
1. Given a saved meal plan, when the person opens Edit targets and taps "Copy from my meal plan", then the four boxes fill with the plan's rounded totals; nothing saves until "Save targets".
2. Given no meal plan, then the button does not show.

## Rules and reasons
- The button only fills the boxes. The person still checks them and taps Save, so targets stay their own choice.

## Data and privacy
- No database change.

## Out of scope
- The coach's targets form for a client.

## Tests
| Criterion | Test file |
|---|---|
| 1–2 | `src/log/PlanEditor.test.tsx` |

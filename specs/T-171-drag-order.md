# T-171: Drag to change the order, day colours, folding cards, and history in the plan

Status: built
Task: [T-171](../tasks/TASKS.md)

## Problem
People want their exercises and foods in the order they do or eat them.
Today the order is fixed once added. Days in a plan also look the same,
an exercise's history is only one tap away inside a workout,
and each exercise card in a workout is long.

## Acceptance criteria
1. Given a list, when an item moves from one place to another, then only its place changes.
2. Given a plan day, when an exercise is dragged (or moved with the arrow keys) to a new place, then the saved plan keeps that order, and the moved exercise leaves any superset.
3. Given a workout, when an exercise is moved, then the workout shows the new order, and it stays when the workout is opened again on this phone.
4. Given a meal in the meal plan, when a food is moved, then the saved plan keeps that order and the totals stay the same.
5. Given the plan editor, when History is tapped for an exercise, then its history and graph open, and Back returns to the plan as it was typed.
6. Given a plan with several days, then the days take turns between two colours from the theme.
7. Given a workout, when an exercise's name is tapped, then its card folds to one line with its sets done, and a second tap opens it with typed boxes kept. Cards start folded, except the first one with sets still to do, and one just added.

## Rules and reasons
- A moved exercise leaves its superset, so no pair changes by surprise.
- Moving inside a workout changes that workout only, like removing (T-130). The plan stays.
- A food moves within its meal. "Copy to" already moves food between meals.

## Data and privacy
- No new tables or columns. Plan exercises already save `position`. Meal plans save items in order.
- A workout's order is kept on this phone only, next to its removed exercises (T-130). Nothing new is sent.

## Edge cases
- One item: no handle.
- New exercises added after a move go to the end.
- Phones: the handle stops the page scrolling while dragging (touch-action: none).
- Arrow keys move one place, for keyboards and screen readers.
- Storage off: the order lasts until the page reloads.

## Out of scope
- Dragging foods between meals, and reordering food log entries.
- Dragging whole days.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/engine/reorder.test.ts` |
| 2, 5 | `src/training/dragOrder.test.tsx` |
| 3 | `src/training/dragOrder.test.tsx` |
| 4 | `src/log/dragFoods.test.tsx` |
| 6, 7 | `src/training/dragOrder.test.tsx` |

# T-054g: Browser test for "Copy from yesterday" and meal plan swaps

Status: built
Task: [T-054g](../tasks/TASKS.md)

## Problem
Two everyday food steps had unit tests only: copying yesterday's meal, and swapping a food in the meal plan.

## Acceptance criteria
1. In a real browser, poha logged yesterday shows "Copy from yesterday" on today's breakfast, and one tap adds it.
2. In a real browser, paneer in a suggested plan swaps for tofu with the same protein, and the saved plan shows tofu.

## Rules and reasons
No change. The test found nothing wrong.

## Tests
| Criterion | Test file |
|---|---|
| 1-2 | `e2e/app.e2e.ts` |

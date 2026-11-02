# T-054g: Browser tests for "Copy from yesterday", meal plan swaps and a late workout

Status: built
Task: [T-054g](../tasks/TASKS.md)

## Problem
Two everyday food steps had unit tests only: copying yesterday's meal, and swapping a food in the meal plan.

## Acceptance criteria
1. In a real browser, poha logged yesterday shows "Copy from yesterday" on today's breakfast, and one tap adds it.
2. In a real browser, paneer in a suggested plan swaps for tofu with the same protein, and the saved plan shows tofu.
3. In a real browser, a workout logged late for yesterday saves a fixed set, and today's bench press starts from last time.

## Rules and reasons
No change. The test found nothing wrong.

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | `e2e/app.e2e.ts` |

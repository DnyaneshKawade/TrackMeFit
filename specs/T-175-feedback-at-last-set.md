# T-175: How hard, right after a muscle's last set

Status: built
Task: [T-175](../tasks/TASKS.md)

## Problem
"How hard?" and "Pump?" were only asked on one sheet after the workout.
By then the first muscle was trained an hour ago, so the answer is less fresh. RP asks at each muscle's last set.

## Acceptance criteria
1. Given a muscle whose planned exercises today all have their sets, then its last exercise asks "How hard was it?" and an optional pump. The end sheet starts with those answers filled in, and saving sends them.
2. Given answers at the last set and a skipped end sheet, then those answers are still saved.

## Rules and reasons
- Asked only when all the muscle's planned sets are done, on its last planned exercise. Warm-up and drop sets don't count.
- The end sheet still asks pain and "didn't feel it" per exercise, and any muscle not answered yet.
- Answers are saved once, with the end sheet, so offline logging works as before.

## Data and privacy
- No new tables or columns. Answers use the same feedback rows.

## Edge cases
- A muscle with extra exercises only (not planned) is asked on the end sheet as before.
- Past workouts are not asked.

## Out of scope
- Using the answers after every workout instead of once a week.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/training/quickFeedback.test.tsx` |

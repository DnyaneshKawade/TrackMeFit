# T-136: Build my own block

Status: built
Task: [T-136](../tasks/TASKS.md)

## Problem
People who know what they want to train need a plan built around it, like RP's builder.
"Suggest a plan" picks days and kit, but treats every muscle the same.

## Acceptance criteria
1. The Training tab has a "Build my own block" button. It asks workouts a week, experience and where you train, as "Suggest a plan" does.
2. It also asks Grow or Keep for chest, back, side delts, rear delts, biceps, triceps, quads, hamstrings, glutes, calves and abs, and one focus muscle (or none).
3. With every muscle on Grow and no focus, the plan is the same as the suggested plan.
4. The focus muscle gets one more exercise on each day that trains it (glutes: on leg days), more starting sets, and "Grow more" (T-082h).
5. A kept muscle keeps only its first exercise of the week and gets "Keep". A day never drops below 3 exercises.
6. The reasons say what the focus and Keep did. "Use this plan" opens the plan editor, and the saved plan keeps the muscle choices.
7. "Suggest a plan" does not ask about muscles.

## Rules and reasons
- "Back is your focus. It gets an extra exercise and more sets."
- "On Keep: Calves. They get fewer sets, enough to hold the muscle."
- The focus muscle can't also be on Keep; its Grow or Keep row is hidden.
- Each exercise still has 2 to 4 sets. The weekly review moves sets from there.

## Data and privacy
No database change. Priorities save in `workout_plans.muscle_priority` (T-082h).

## Edge cases
- Everything on Keep: days keep at least 3 exercises.
- At home or with no equipment, the extra exercise comes from that kit. If none fits, no exercise is added.
- From 60, the gentle defaults (T-082l) still apply.

## Out of scope
More than one focus muscle, and choosing the extra exercise.

## Tests
| Criterion | Test file |
|---|---|
| 3–5 | `src/training/buildBlock.test.ts` |
| 1, 2, 6, 7 | `src/training/buildBlock.test.tsx` |

# T-179, T-180, T-181: Workout engine fixes from the research check

Status: built
Task: [T-179, T-180, T-181](../tasks/TASKS.md)

## Problem
We checked the workout engine against the research (`reviews/engine-vs-evidence.md` in the project files). Three small gaps came up.

## Acceptance criteria
1. (T-179) Given an intermediate or advanced lifter, when the plan maker builds 2 to 6 days, then chest, back, quads and hamstrings start at 10 or more sets a week. Beginners keep the lower start.
2. (T-180) Given someone 60 or over, when they ask for 4 days, then they get 4 days, with a note that 3 is our pick. More than 4 becomes 4. Gentle reps stay.
3. (T-181) Given a superset of two exercises for the same main muscle, when it shows in the plan or the workout, then a warning names a better pair. Different muscles get no warning.

## Rules and reasons
- "Big muscles start at about 10 sets a week. The weekly review adds sets when you recover well." (ACSM 2026, Pelland 2025.)
- With only 2 exercises a week for a main muscle, each may have 5 sets to reach 10.
- "At 60 and over, we suggest 3 workouts a week. 4 is fine if you recover well."
- "Both work your chest. You'll lift less on the second one. Pair opposite muscles instead, like chest and back." (Zhang 2025.) The pair can stay.

## Data and privacy
No data changes.

## Out of scope
- Plans across many blocks, and more training to failure. The research shows no extra growth.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/training/starterPlan.test.ts` |
| 2 | `src/training/olderDefaults.test.ts` |
| 3 | `src/engine/superset.test.ts`, `src/training/Workouts.test.tsx` |

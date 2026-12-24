# T-232: Coach part 3 (months plan and skipped days)

Status: built
Task: [T-232](../tasks/TASKS.md)

## Problem
A good coach plans months ahead, not just the next week. Long diets without a rest are hard to keep up. People also skip the same weekday again and again, and a coach would offer to move it. This is plan parts C4 and C5 in the AI coach plan.

## Acceptance criteria
1. Given a goal to lose, when the plan is made, then losing is split into blocks of at most 12 weeks with 2-week diet breaks, then a 4-week hold. A goal weight sizes it at 0.6% a week.
2. Given a goal to gain, then it is build 16 weeks, then hold 4. Keeping weight or recomp is hold 4.
3. Given a phase in progress, then the plan says the week; when it ends, it offers the next phase with a reason and its research.
4. Given Progress, when the person sees the plan for their goal, then they can start it.
5. Given a phase that ended, then they move on with "Start it", or "Not yet" hides it for a week.
6. Given a new goal, then a new plan is shown to start.
Patterns: given most skips on one weekday, then the app offers to move that workout to the next free day, with no workouts or skips there.

## Rules and reasons
- Nothing moves by itself. Diet targets still change only when the person or coach sets them.
- The reasons: "You have lost for a while. A short break eases hunger and keeps you going." (Byrne 2018, Peos 2021). "Keeping your new weight for a while helps you keep it off." (Trexler 2014, Peos 2021).

## Data and privacy
Kept on this phone in localStorage (`tmf-months-plan:<user>`). No new tables.

## Edge cases
- No goal weight: one 12-week block. Very large goals: at most 4 losing blocks are planned.
- The plan is fixed when started, so day-to-day weight changes don't redraw it.
- Private mode: the plan lasts for the visit.

## Out of scope
Changing calorie targets for a break or hold (the person sets them), festival and travel weeks (T-153 stays parked).

## Tests
| Criterion | Test file |
|---|---|
| 1–3 | src/engine/phasePlan.test.ts |
| 4–6 | src/progress/monthsPlan.test.tsx |
| Patterns | src/engine/patterns.test.ts (3, 4) |

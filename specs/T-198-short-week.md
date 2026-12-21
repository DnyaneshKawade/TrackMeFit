# T-198: A week off or a half week can count as the light week

Status: built
Task: [T-198](../tasks/TASKS.md)

## Problem
DK: missed workouts should count. A whole week off is rest like a light week, marked or not. Half a week may be too. The app should ask the person, not decide.

## Acceptance criteria
1. Given a week with no workouts, then the plan card asks if it was the light week.
2. Given half the plan's workouts or fewer in the last 7 days, then it asks too; with more, it does not.
3. Given the light week, a block started in the last 7 days, or no workout earlier in the block, then it does not ask.
4. Given the question, when the person taps "Yes, start week 1", then the next block starts at week 1 today.
5. Given the question, when the person taps "No, keep my week", then the week stays and the app waits 7 days before asking again.

## Rules and reasons
- Looks at the last 7 days of plan workouts done. Skipped days don't count as workouts.
- "You had a week off. Rest like that can count as your light week."
- "You did 2 of 4 workouts in the last 7 days. That can count as your light week."
- The app never restarts the block by itself.

## Data and privacy
- Yes sets `block_started_on` to today, as "Start next block" does. No new columns.
- No is kept on the phone only (`tmf:short-week-no:<plan>`). Storage off means it asks again.

## Edge cases
- Offline (workouts not loaded): no question.
- Two workouts on one day count as two.

## Out of scope
- Changing sets or weights for a short week.

## Tests
| Criterion | Test file |
|---|---|
| 1–5 | `src/training/shortWeek.test.tsx` |

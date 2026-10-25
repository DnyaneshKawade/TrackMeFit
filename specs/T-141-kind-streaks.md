# T-141: Kind streaks

Status: built
Task: [T-141](../tasks/TASKS.md)
Builds on the weekly count from [T-101c](T-101c-layouts.md). Study: `reviews/keep-people-coming-back.md` (findings 9 and 16).

## Problem
Chain streaks shame people when they break. A kind week count still helps people come back, without guilt.

## Acceptance criteria
1. Given food or a workout on a day this week, then that day counts. Days from last week don't count.
2. Given missed days, then up to 2 past days a week count as free rest days. Today is never a missed day.
3. Given a plan day skipped on purpose, then it counts as a planned rest day and keeps the 2 free days.
4. Given gaps in the week, then the line is never sad. It says "X of 7 days this week. Rest days count too."
5. The Food tab shows 7 dots, Monday to Sunday, and the line. Rest days are grey, never red.
6. Given "Hide" on the Me page, then the Food tab shows no week count.

## Rules and reasons
- The count is days done plus rest days, so it never goes down during the week.
- 7 of 7 says "A full week. Well done."
- With no rest days yet, the old line stays: "X of 7 days logged this week."
- The count shows only after something is done this week, as in T-101c.

## Data and privacy
- No database change. Uses food logs and workout summaries the person already has.
- The hide switch is kept on this phone (`tmf-week-count`), like the look.

## Edge cases
- Workouts can't load: food alone counts.
- Local storage blocked: the count shows.

## Out of scope
Reminders (T-100), the comeback win (T-151), the Monday week card (T-149).

## Tests
| Criterion | Test file |
|---|---|
| 1-4 | `src/log/kindWeek.test.ts` |
| 5-6 | `src/log/kindWeek.test.tsx` |

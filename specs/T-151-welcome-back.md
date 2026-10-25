# T-151: Welcome back

Status: built
Task: [T-151](../tasks/TASKS.md)
Study: `reviews/keep-people-coming-back.md` (findings 4, 6 and 10).

## Problem
People who miss a few days often feel guilty and stop. A kind note, and a win for coming back, helps them return.

## Acceptance criteria
1. Given 2 quiet days in a row, then the Food tab shows "No stress. Log one thing today and you are back." once for that quiet stretch.
2. Given food or a workout today after quiet days, then it shows "Welcome back! Coming back is the real skill. 🎉".
3. Given quiet days and today is a Monday, the 1st or their birthday, then it offers a fresh start. People who are doing well get no reset.
4. New people get nothing. No message lists missed days.
5. OK hides a note for good. The comeback win is a new note, so it still shows.

## Rules and reasons
- A quiet day has no food and no workout. A day skipped on purpose in the plan is a planned rest, so it is not quiet.
- The comeback win is the best idea from a study of 54 ideas (Milkman 2021).
- Targets never go down as a punishment. This feature does not touch targets.

## Data and privacy
- No database change. Reads the last 30 days of food and workouts, the first food day and the birth date.
- Seen notes are kept on the phone (`tmf:welcome:<user>`).

## Edge cases
- Nothing in 30 days but used before: the note still shows.
- Reads fail: no note shows.

## Out of scope
Reminders and push messages (T-100).

## Tests
| Criterion | Test file |
|---|---|
| 1-4 | `src/engine/welcomeBack.test.ts` |
| 5 | `src/log/welcomeBack.test.tsx` |

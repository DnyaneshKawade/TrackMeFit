# T-148: Small wins and milestones

Status: built
Task: [T-148](../tasks/TASKS.md)

## Problem
People quit when progress feels slow. A short, calm note at real milestones helps them keep going.

## Acceptance criteria
1. Given the first food logged today or the first workout done, then the app shows that win once.
2. Given 10 or 25 workouts done (skipped days left out), then the app shows that win, only just after the count is reached.
3. Given food logged on all 7 days of a week, or protein at 90 % of the target on 5 days, then the app shows that win once that week.
4. Given the goal is to lose or gain, when the average weight has moved 2 kg (then 4, 6 ...) the right way, then the app shows that win. One light morning does not count.
5. Given several wins, then the bigger win comes first, a seen win never shows again, and at most one win shows a day.

## Rules and reasons
- Weight wins use the average weight against the first weigh-in, so daily ups and downs don't count.
- Each message is one or two short sentences with one emoji, for example "You have lost 4 kg since you started. 🎉".
- The win shows on today's Food page with an OK button. OK hides it for good.

## Data and privacy
- No database change. Reads food logs, workouts, weigh-ins and targets the person already has.
- Seen wins are kept on the device (`tmf:wins:<user>` in local storage). Losing them only means a win may show again.

## Edge cases
- No protein target: no protein win. No goal, or a keep-weight goal: no weight wins.
- Old users with 40 workouts don't get a "10 workouts" note.
- Local storage blocked: the app still works, and wins may repeat.

## Out of scope
Streaks (T-141), week cards (T-149), sharing wins, push notices.

## Tests
| Criterion | Test file |
|---|---|
| 1-5 | `src/engine/wins.test.ts` |
| 1, 5 | `src/log/smallWin.test.tsx` |

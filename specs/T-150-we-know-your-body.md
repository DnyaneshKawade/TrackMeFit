# T-150: "We now know your body"

Status: built
Task: [T-150](../tasks/TASKS.md)
Builds on [T-067d](T-067d-weekly-check.md), which learns the real burn.

## Problem
The first burn number is a guess. When 3 weeks of logs show the real number, that is a big moment. People should see it.

## Acceptance criteria
1. The burn is learned only after 3 weeks of weight and 14 days of food, as in T-067d.
2. The first guess comes from the setup answers. Without them, nothing is learned.
3. Once learned, the Food tab shows a win: "We now know your body. You burn about 2,150 calories a day. 🎉" It comes before smaller wins and shows once.

## Rules and reasons
- The learned number moves halfway from the guess, and at most 500 calories, as in T-067d.
- It shows for any goal, not only for weekly steps. Targets do not change here.

## Data and privacy
- No database change. The wins read now covers 3 weeks of food instead of 1.
- Seen wins stay on the phone, as in T-148.

## Edge cases
- Not enough data: no win.
- Missing setup answers: no win.

## Out of scope
The journey bar (T-159).

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | `src/engine/bodyLearned.test.ts` |
| 3 | `src/log/smallWin.test.tsx` |

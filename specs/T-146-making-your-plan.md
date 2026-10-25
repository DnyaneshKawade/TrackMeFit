# T-146: Making your plan, and First steps

Status: built
Task: [T-146](../tasks/TASKS.md)
Study: `reviews/keep-people-coming-back.md` (findings 7 and 8).

## Problem
A plan feels made for you when you see the work behind it. A first-steps card that starts part-full gets finished more often.

## Acceptance criteria
1. After the last setup question, a short "Making your plan" screen names each step, then the plan opens.
2. The plan page shows a calm note: "Good choice. Your plan is made for you. It is safe and simple. You can change anything." It does not show when changing answers later.
3. The lines name the training days, like "Your 3 training days".
4. The Food tab shows "First steps: 2 of 5 done". Setup and the plan are ticked. Left: log one meal, log one workout, weigh in again on another day.
5. "Hide" hides the card for good. When all 5 are done, it goes away.

## Rules and reasons
- Each line shows for 0.7 seconds, about 3 seconds in all. Showing the work makes a result feel more valued (Buell and Norton 2011).
- The screen only shows on first setup, not in "Your details".
- Setup saves the first weigh-in, so the weigh-in step needs a second one.

## Data and privacy
- No database change. Reads the first food day, the workout count and weigh-ins.
- The hide choice is kept on the phone (`tmf:first-steps:<user>`).

## Edge cases
- Reads fail: no card shows.
- Old users who did all 5 steps never see the card.

## Out of scope
The setup questions about when to log (T-147).

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | `src/profile/Onboarding.test.tsx` |
| 4 | `src/engine/firstSteps.test.ts` |
| 5 | `src/log/firstSteps.test.tsx` |

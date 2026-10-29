# T-177: Sets change after every workout

Status: built
Task: [T-177](../tasks/TASKS.md)

## Problem
Sets changed only in the weekly review, which people had to open themselves.
RP Strength changes sets right after each workout. DK chose that way.

## Acceptance criteria
1. Given a finished plan workout today with saved answers, when a trained muscle should change, then a "Changes for next time" screen shows each change and its reason.
2. Only the muscles trained in that workout are looked at.
3. One workout adds one set at most, even when the answers would add two.
4. "Apply these changes" saves the new sets. "Keep my plan as it is" leaves the plan alone.
5. When nothing would change, no extra screen shows.
6. After one workout there is never a light week. The weekly review still decides that.
7. The weekly review no longer adds or cuts sets from answers, so changes are not counted twice. It keeps Keep, swaps and the light week.

## Rules and reasons
- Nothing changes until the person taps Apply, as in the weekly review.
- One set at most per workout, because a muscle is trained more than once a week.
- Swaps for a lift that hurt or was not felt show on the same screen.

## Data and privacy
- No new tables or columns. Uses the plan, history and answers already saved.

## Edge cases
- A past workout opened from history shows no screen.
- A workout without a plan shows no screen.
- Skipping the questions with no answers shows no screen.
- A failed save shows an error and keeps the screen open.

## Out of scope
- Changing weights or reps. Those already go up set by set.

## Tests
| Criterion | Test file |
|---|---|
| 2, 3, 6, 7 | `src/training/setsAfterWorkout.test.ts` |
| 1, 4, 5 | `src/training/nextTime.test.tsx` |
| 7 | `src/training/Review.test.tsx` |

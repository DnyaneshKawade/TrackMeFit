# T-149: "Your week" and "Your month" cards

Status: built
Task: [T-149](../tasks/TASKS.md)
Study: `reviews/keep-people-coming-back.md` (fresh starts, wins first).

## Problem
People forget what they did last week. A short look back, wins first, with one next step, helps them keep going.

## Acceptance criteria
1. Given last week had food, workouts or protein days, then the card lists those wins first. Weight counts only when the average moved toward the goal.
2. Given weight moved away from the goal, then it is not shown as a win. An empty week says "A new week is a fresh start."
3. The card gives one next step: food days first, then protein days, then workouts. Else "Keep the same plan this week."
4. The month card shows the average weight on the first and last day, as before and now.
5. The Food tab shows at most one card a day, month first. OK hides it, and it never shows again.
6. One read of food and one of workouts cover both cards. Skipped days don't count. A period with nothing logged gets no card.

## Rules and reasons
- The week card is for last Monday to Sunday. It shows from Monday until OK.
- The month card shows in the first 7 days of a month, for the month before.
- Each next step has a short reason, like "It helps the app learn your body."
- No sad words and no list of missed days.

## Data and privacy
- No database change. Reads food logs, workouts, weigh-ins and the protein target.
- Seen cards are kept on the phone (`tmf:cards:<user>`).

## Edge cases
- No weigh-ins: no weight win and no before and after.
- No protein target: no protein win or protein step.
- Reads fail: no card shows.

## Out of scope
Photos in the month card (T-158), the comeback message (T-151).

## Tests
| Criterion | Test file |
|---|---|
| 1-4, 6 | `src/engine/weekCard.test.ts` |
| 5 | `src/log/weekCard.test.tsx` |

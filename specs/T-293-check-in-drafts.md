# T-293: Drafted check-in replies and a review queue

Status: built
Task: T-293 in tasks/TASKS.md. Plan: coach part 2, E1.

## Why
Coaching-software reports put writing check-in replies at about 4 to 7 hours a week for a coach.
The app already reads a person's week (src/engine/coach.ts). Now it drafts the coach's reply too.

## What
- `src/engine/checkInDraft.ts` drafts a reply with one win, one change with its reason, and one habit.
- It adds one target step when the numbers call for it. It is always the coach's choice.
  - Calories: weight flat for a fat-loss goal, or not rising for a gain goal, while calories were within 10% of target on 5+ days. The step is 5% (100 to 200 calories). Protein stays the same; carbs and fat share the change.
  - Losing over 1% a week: add 150 calories.
  - Protein set under 1.6 g per kg: raise it, keeping calories the same.
  - Food logged on fewer days: no change. The reply asks to follow the plan first.
- The coach sees the draft in the reply box, with the suggested change, its reason and "Why?" research.
  - "Save this change when I send" is ticked by default.
- Clients shows "Check-ins to answer" with a count. "Start with" opens the first one; "Next check-in" opens the next.
  - This uses one request for all clients.

## Why people come back
Replies arrive faster and every week, which keeps clients going (supportive accountability, Mohr 2011).

## Acceptance criteria
Engine tests in src/engine/checkInDraft.test.ts; screen tests in src/coach/checkInQueue.test.tsx.
1. Weight flat while on target: a 100-calorie step, protein kept, with the reason.
2. Food logged on few days: no change; the reply asks to follow the plan.
3. Losing too fast: adds 150 calories.
4. Protein set low: raised to 1.6 g per kg, calories the same.
5. Gain goal with flat weight: adds calories. No check-in means no draft.
6. On track with good targets: everything stays the same.
7. The coach goes client by client. Each reply is drafted, and the change is saved with it.
8. The coach can change the draft and send it without the target change.

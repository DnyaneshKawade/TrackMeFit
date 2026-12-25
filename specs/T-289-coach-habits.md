# T-289: Coach habits

Status: built
Task: T-289 (study gap C6, trackmefit-notes/coach-platform-study-dec-2026.md)

## What
- On a client's page, the coach adds up to 3 small daily habits, like "Walk 20 minutes".
- Each habit shows how many of the last 7 days it was done, the days in a row, and what to do next.
- The client sees "Your habits today" on the Your coach card and ticks each one.

## Why it works
Small habits, tracked daily, are the core of habit coaching (Fogg tiny habits; Lally 2010 habit study). Three at most keeps it doable.

## Why people come back
Trigger: the habits on the coach card. Action: one tap to tick. Reward: the streak grows and the coach sees it. Investment: the coach's habits. No shame on a missed day: the coach line suggests making it smaller.

## Rules
- Only the coach adds or removes habits; only the client ticks them.
- Ticks only for yesterday, today or tomorrow (time zones).
- Removing a habit removes its ticks. An ended link hides them. The data export includes them.

## Acceptance criteria
1. Only the coach adds habits, 3 at most; both sides can read them. Test: src/db/coachHabits.test.ts 1.
2. Only the client ticks, for today or yesterday; the coach sees the ticks. Test: coachHabits.test.ts 2.
3. Removing a habit removes its ticks; an ended link hides them. Test: coachHabits.test.ts 3.
4. Counts the streak, even before today is ticked. Test: src/engine/habits.test.ts 4.
5. Tells the coach what to do, with a reason. Test: habits.test.ts 5.
6. The coach adds habits, up to 3, and removes one. Test: src/coach/habits.test.tsx 6.
7. The client ticks a habit and sees the streak. Test: habits.test.tsx 7.

# T-162: Message bell on Today

Status: built
Task: [T-162](../tasks/TASKS.md)

## Problem
Today stacked up to four blue boxes (week dots, welcome back, small win,
"Your week", first steps) above the meal plan. The page felt crowded, and
the food log was pushed down (DK, 25 Oct 2026, chose "Bell + one card").

## Acceptance criteria
1. Given more than one message, Today shows only the most important one, and
   the bell says how many there are.
2. Given the bell is opened, it lists every message; OK clears one, the count
   drops, and Today shows the next one.
3. Given no messages, the bell has no count, and opening it says "No new
   messages. Wins and notes show here."
4. Given the week count is on, the week dots sit inside the "Today: X of 4
   done" box, not in a box of their own.

## Rules and reasons
- Order: welcome back, small win, "Your week" or "Your month", first steps.
  A kind note after a gap matters most; first steps can wait.
- Calorie step offers stay on Today. They ask for a choice about the plan.
- "Seen" stays per device, as before (T-148, T-149, T-151).

## Data and privacy
No data changes.

## Edge cases
- Other days: the bell shows no count; messages belong to today.
- While the list is open, the Today card hides so a message shows once.

## Out of scope
Phone alerts. They are T-163, opt-in and limited to three kinds.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3, 4 | `src/log/messageBell.test.tsx` |

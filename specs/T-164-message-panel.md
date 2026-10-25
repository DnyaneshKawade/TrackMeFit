# T-164: Message panel from the side

Status: built
Task: [T-164](../tasks/TASKS.md)

## Problem
The bell (T-162) opened its list inside the page, pushing Today down. DK
asked for a panel on the side, like Instagram or Facebook (25 Oct 2026).

## Acceptance criteria
1. Given the bell is tapped, the messages open in a panel that slides in from
   the right, over the page and the tabs.
2. Given the panel is open, a tap outside it, Escape or Close shuts it, and
   Today shows its one message again.

## Rules and reasons
- The panel takes most of a phone's width and at most 380 px on big screens.
- It slides in only when the phone allows motion.

## Data and privacy
No data changes.

## Edge cases
Long lists scroll inside the panel. The notch and home bar keep their space.

## Out of scope
Phone alerts (T-163).

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/log/messageBell.test.tsx` (test 5) |

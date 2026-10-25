# T-048: Copy a meal or a whole day

Status: built
Task: [T-048](../tasks/TASKS.md)

## Problem
Many people eat the same food on many days. Today they can copy yesterday's
meals one by one (T-160). They can't copy food from an earlier day, or a
whole day in one tap.

## Acceptance criteria
1. Given an earlier day with food, when the person taps "Add this day to today", then every food from that day is added to today, in the same meals.
2. Given an earlier day, when the person taps "Add to today" on a meal, then only that meal's food is added to today. Empty meals have no button.
3. Given today, or an earlier day with no food, then no copy buttons show.
4. Given the connection drops part way, then the foods already saved stay, and the person sees how many were added.

## Rules and reasons
- The copies are new entries. The earlier day stays as it was.
- A copy is never a meal plan tick, so the plan does not count it as eaten.
- Foods are saved one at a time, so a lost connection keeps what was saved.
- After a copy the person sees "Added 3 foods to today."

## Data and privacy
- No database change. Copies are normal food log entries with the same
  food, amount and numbers.

## Edge cases
- Offline: the offline store keeps the copies and sends them later.
- Tapping twice adds the food twice. Each copy can be removed as usual.

## Out of scope
- Weekly averages: the Progress tab already shows the 7-day average per day
  against the targets (T-062).
- Copying to a day other than today.

## Tests
| Criterion | Test file |
|---|---|
| 1-4 | `src/log/copyDay.test.tsx` |

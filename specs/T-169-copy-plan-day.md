# T-169: Copy a day in a workout plan

Status: built
Task: [T-169](../tasks/TASKS.md)

## Problem
DK asked for this on 25 Oct 2026. While planning a split, the same day often comes twice, like Push A and Push B. People had to add each exercise again by hand.

## Acceptance criteria
1. Given a plan day, when the person taps "Copy day" and then "New day", then a new day is added at the end with the same name, exercises, sets and reps.
2. Given a plan day, when the person copies it to another day, then the copies are added after that day's own exercises.
3. Given an unnamed target day, then it takes the copied day's name.
4. Given a plan already has 14 days, then "New day" is not offered.

## Rules and reasons
- Copies go after the target's own exercises, so nothing already typed is lost. Unwanted ones can be removed with ✕.
- Nothing is saved until the person taps "Save plan".

## Data and privacy
- No database change. Copies save as normal plan exercises.

## Out of scope
- Copying a day from another plan.

## Tests
| Criterion | Test file |
|---|---|
| 1-4 | `src/training/copyDay.test.tsx` |

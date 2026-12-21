# T-199: Go to a day from the calendar, and sort your exercises

Status: built
Task: [T-199](../tasks/TASKS.md)

## Problem
DK, as in FitNotes: tapping a date in Records and progress should go to that day's workout. The "Open" link was small and easy to miss. Empty days did nothing. The exercise list under the calendar had one fixed order.

## Acceptance criteria
1. Given a day with a workout, when the person taps it, then each workout has a "Go to workout" button that opens it.
2. Given a past day with no workout, when the person taps it, then "Log a workout on this day" opens Start a workout on that date.
3. Given a day after today, then it can't be tapped.
4. Given the exercise list, then it sorts by last done (newest or oldest first), done most, or name.

## Rules and reasons
- Days more than a year back can't start a workout, as on Start a workout.
- The sort is kept for this visit only.

## Data and privacy
- No database change.

## Edge cases
- A day with a workout also offers "Log another workout on this day".

## Out of scope
- Sorting the calendar itself.

## Tests
| Criterion | Test file |
|---|---|
| 1–4 | `src/training/calendarDay.test.tsx` |

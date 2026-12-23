# T-196: A finished workout stays finished

Status: built
Task: [T-196](../tasks/TASKS.md)

## Problem
DK found a bug. After Done and the questions, the workout clock kept running. Opening today's workout again showed the clock still counting and the Done button again. The workout was not shown as finished anywhere. DK also asked for a trophy with a burst on finishing.

## Acceptance criteria
1. Given a workout finished with Done, when it is opened again, then the clock stays still and shows "✓ Done in" with its time. Close replaces Done. The list marks it "✓ Done".
2. Given a finished workout, when a new set is logged, then it is open again. Done comes back and the clock runs.
3. The finish time is kept once per workout on this phone. Times older than 2 days are cleared.
4. The finish screen shows a trophy with confetti flying out once. With reduce motion on, it stays still.

## Rules and reasons
- The clock stops when Done is tapped, not when the questions are answered.
- The finish screen's time uses the same stop time.
- Close leaves without the finish screen and questions again.

## Data and privacy
- No database change. The finish time lives only on the phone, like the start time (T-116).

## Edge cases
- Another phone does not know the finish time, so it shows the workout as open.
- Sets deleted down to none: the workout is no longer finished, so an empty one can still be dropped (T-186).

## Out of scope
- Saving a finished flag or workout length to the database.

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | `src/training/workoutDone.test.tsx` |
| 1, 4 | `e2e/app.e2e.ts` (logs a bench press set) |

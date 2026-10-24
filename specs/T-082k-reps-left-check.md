# T-082k: Reps left check

Status: built
Task: [T-082k](../tasks/TASKS.md)

## Problem
Most people guess "reps left" too high, so they stop too soon. The engine trusts that guess (T-082b).
RP checks it once a block: one all-out set on a safe move.

## Acceptance criteria
1. Given week 2 or later of a hard block, the check is due on the first one-joint move per muscle, once a block.
2. Given 3 or more reps above the guess, then "You had more left than you thought. Try a little closer to failure."
3. In a workout, the last set of the curl asks for as many good reps as you can, marks it "to failure" with 0 reps left, then shows the result.
4. Once done in this block, it is not asked again.
5. Next time, the all-out set does not count as going too close to failure.

## Rules and reasons
- Guess = the set before: its reps plus its reps left (or the week's aim when not logged).
- Gap of 3 or more: "You had more left than you thought. Try a little closer to failure."
- Otherwise: "Good guess. Your reps left were about right."
- Never on squats, deadlifts or presses: only one-joint moves. Never in week 1 or a light week.

## Data and privacy
No new data. The all-out set uses the existing "to failure" set tag; that tag also tells the app the check is done.

## Edge cases
- A plan exercise with 1 set: that set is the all-out set.
- The person removes the all-out set: the prompt comes back.
- A past workout older than the loaded history may be missed; the check may then come once more.

## Out of scope
Changing the engine's reps-left aim from the result.

## Tests
| Criterion | Test file |
|---|---|
| 1–2 | `src/engine/repOut.test.ts` |
| 3–5 | `src/training/repOut.test.tsx` |

# T-046a: Training after being sick, and fresh exercises at a new block

Status: built
Task: [T-046](../tasks/TASKS.md)

## Problem
After a cold or fever, people don't know whether to rest, carry on or start over. At a new block, an exercise that gave no gains stays in the plan unless the person thinks to swap it.

## Acceptance criteria
1. Given the person is still sick, when they answer, then fever, cough, stomach or aches mean rest, and a cold only in the head allows an easy workout.
2. Given they are well again, when they missed a few days, then they carry on. After 7 days (3 for fever or aches) they take a light week now, unless it is already a light week.
3. Given 14 or more missed days, when they answer, then they start a new block at week 1.
4. Given a block's workouts, when the block screen opens, then exercises with under 1% gain are ticked to swap, the least gain first, each with its reason.
5. Given many such exercises, when picks are made, then at most a third of the plan's exercises change, and only after 4 or more workouts.

## Rules and reasons
- Rest: "Rest for now. Train again after a full day with no fever."
- Easy: "A cold only in your head? An easy workout is fine. Do fewer sets and stop early."
- Light week: "You missed 5 days. Take a light week now. It helps your body get back." The button starts it, like "Light week now".
- Restart: "Start a new block at week 1. Your weights will start lighter." The usual weights-after-a-break rule (T-082f) makes the first weights lighter.
- Fresh pick: "No gains on Lat pulldown this block. A new exercise can help you grow again."
- The sick check uses the common "neck check" for exercise when ill. The day counts are cautious picks (inferred). The screen says it is not medical advice.

## Data and privacy
- No new tables or columns. Sick answers are not saved.
- Fresh picks read the block's workouts once (`sessionsBetween`).

## Edge cases
- Offline: the block's workouts can't load, so nothing is ticked. Swaps still work by hand.
- Bodyweight exercises with no weight have no best, so they are never picked.

## Out of scope
- Learned MEV and MRV per person and the "felt the muscle" answer (T-046b).

## Tests
| Criterion | Test file |
|---|---|
| 1–3 | `src/engine/sickDays.test.ts` |
| 4, 5 | `src/engine/freshExercises.test.ts` |
| 2, 4 | `src/training/sickAndFresh.test.tsx` |

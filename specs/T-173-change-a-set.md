# T-173: Change a logged set

Status: built
Task: [T-173](../tasks/TASKS.md)

## Problem
A typo in a logged set could only be fixed by removing it and logging it again.
People want to tap a set and fix its weight, reps or reps left.

## Acceptance criteria
1. Given a logged set, when the ✎ pen is tapped, then the set's weight, reps, reps left, tag, mini-sets and note fill the usual boxes, with a note that this set is being changed. When "Save change" is tapped, the set shows the new values in the same place, and the boxes go back to what they held.
2. Given a change that does not save, then the old set stays as it was and an error says so.
3. Given wrong values (empty, or outside the usual limits), then nothing is saved and the same message as logging shows.

## Rules and reasons
- The changed set is saved first, then the old one is removed. A failed change never loses a set.
- The tag (warm-up, drop set, failure, myo-reps), mini-sets and note can change too.
- The set's place stays the same. Cancel puts the boxes back as they were.

## Data and privacy
- No new tables or columns. It uses the same add and remove as logging, so it also works offline.

## Edge cases
- Offline: both steps wait in the outbox like any set.
- A past workout opened from history can be changed the same way.

## Out of scope
- Changing a cardio set's time or distance.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2, 3 | `src/training/changeSet.test.tsx` |

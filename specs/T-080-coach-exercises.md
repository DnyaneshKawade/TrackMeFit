# T-080: A coach makes a new exercise for a client

Status: built
Task: [T-080](../tasks/TASKS.md)

## Problem
A coach editing a client's plan could only pick from the library.
A coach's own exercises were private, so templates dropped them for the client.

## Acceptance criteria
1. A coach adds an exercise to an active client's list. The client sees it as their own.
2. A coach can't add for an ended client or a stranger, and can't change or hide the client's exercises.
3. A template with the coach's own exercises copies them to the client's list, or uses one of the client's with the same name.
4. In a client's plan, "+ New exercise" saves the exercise in the client's list and puts it in the plan.

## Rules and reasons
- The exercise belongs to the client, so it stays with them if the coach link ends.
- Only the client changes or removes it.

## Data and privacy
- Migration `20261215000000_coach_exercises.sql`: one new rule lets an active coach add rows to `custom_exercises` for their client.
- No new columns. The client's "Download my data" already holds their exercises.

## Edge cases
- Same name already in the client's list: that one is used, so no copy is made.
- Offline: the save fails with the usual message and the plan isn't changed.

## Out of scope
- A coach editing or removing a client's exercise.

## Tests
| Criterion | Test file |
|---|---|
| 1, 2 | `src/db/coachExercises.test.ts` |
| 3, 4 | `src/coach/ClientView.test.tsx` |

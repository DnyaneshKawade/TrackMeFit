# T-271: A sudden jump on the scale

Status: built
Task: [T-271](../tasks/TASKS.md)

## Problem
A big overnight gain scares people, and some quit. A good coach explains it is water.
For women, the days around a period often add 1 to 2 kg.

## Acceptance criteria
1. Given today's weigh-in is 1 kg or more over the average before it, Progress explains it is mostly water and the average moved little.
2. Women up to 52, or with no birth date, also read that a period can add 1 to 2 kg. Men and older women do not.
3. No note for a small change, a weigh-in not from today, or fewer than 4 weigh-ins.
4. The note shows on Progress above the average weight.

## Rules and reasons
- Title: "Up 1.3 kg today? Don't worry." Then: fat does not build up this fast; salt, a big meal or poor sleep hold water; the average moved only 0.1 kg.

## Data and privacy
- No new data or tracking of periods. Uses weigh-ins, sex and birth date already saved.

## Edge cases
- Sex not set: no period line.

## Out of scope
- Cycle tracking.

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | src/engine/weightJump.test.ts |
| 4 | src/progress/Progress.test.tsx |

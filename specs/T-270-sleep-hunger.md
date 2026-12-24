# T-270: Sleep and hunger

Status: built
Task: [T-270](../tasks/TASKS.md)

## Problem
Poor sleep makes people hungrier and the plan harder, but few notice the link.
A top coach spots it in the person's own weeks and says so kindly.

## Acceptance criteria
1. Given at least 2 weeks of poor sleep (1-2) and 2 of good sleep (4-5), when good weeks feel at least 1 point fuller, then the weekly check says "In weeks you sleep badly, you feel hungrier." with what it is based on.
2. Given no hunger answers, when good-sleep weeks score the food plan at least 1 point higher, then it says the plan feels harder after poor sleep.
3. Given too few weeks or no real gap, nothing is said.
4. Only the last 12 weeks count.
5. The weekly check shows it in a "Something we noticed" box with a "Why?" card.

## Rules and reasons
- Facts from the person's own checks, no blame. The tip says why: poor sleep makes hunger stronger.
- "Why?" uses the existing sleep evidence.

## Data and privacy
- No new data. Reads the weekly checks already saved.

## Edge cases
- Older checks without a hunger answer: falls back to the food plan score.

## Out of scope
- Daily sleep logging; only weekly check answers are used.

## Tests
| Criterion | Test file |
|---|---|
| 1-4 | src/engine/sleepLink.test.ts |
| 5 | src/coach/weeklyCoach.test.tsx |

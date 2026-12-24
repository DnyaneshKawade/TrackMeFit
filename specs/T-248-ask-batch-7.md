# T-248: Ask batch 7 and gym exercise cards

Status: built
Task: [T-248](../tasks/TASKS.md)

## Problem
DK asked for 10,000+ Ask cards, written 1,000 at a time. Batch 7 adds 1,000 new questions people ask. It also adds a how-to card for each gym exercise in the app's list.

## Acceptance criteria
1. Given "how many calories in" a dish, when asked, then the card for that dish shows, not another food.
2. Given any card that sends people to a doctor or is about health, when shown, then it carries the "not medical advice" note.
3. Given the full library, when every way of asking is tried, then each finds its own card (probe and test 4).
4. Given 20,000 cards, when the index is built, then it builds in under a second and answers in under 20 ms.

## Rules and reasons
- A health answer always shows the note, to follow store health rules (Google Play health policy).
- No card promises fast results (ASCI rules). Kidney and heart answers send people to their doctor.

## Data and privacy
No tables change. Cards are fixed text built into the app.

## Edge cases
Words that frame a question ("how many") no longer pull in a different food's card.

## Out of scope
Answers written by a chat AI.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/engine/ask.test.ts` (12) |
| 2 | `src/engine/ask.test.ts` (13) |
| 3 | `src/engine/ask.test.ts` (4, 10) |
| 4 | `src/engine/ask.test.ts` (11) |

# T-054e: Browser test for logging food, typos and undo

Status: built
Task: [T-054e](../tasks/TASKS.md)

## Problem
A browser test of search, a new food, quick add, change and remove found two gaps.
Search on the phone found nothing for a typo like "chiken curry". Only the database search forgave typos.
The bin removed a food at once, with no way back after a slip of the finger.

## Acceptance criteria
1. Given a misspelt food name, when searching on the phone, then close spellings are found.
2. Given a correct spelling, when it matches, then typo matches rank below it.
3. Given a short word, when it has a typo, then nothing is guessed.
4. Given a removed food, when Undo is tapped, then the same food, amount and meal come back.
5. Given the undo note, when it is closed or the day changes, then it goes away and the food stays removed.
6. In a real browser: a typo finds the dish, a new food is saved and logged, its amount changes, a quick add is logged, and a removal is undone.

## Rules and reasons
- Typos allowed in one word: none under 4 letters, 1 up to 6 letters, 2 from 7 letters.
- Typo matches rank after every exact match, fewest typos first. Then they rank as the words they meant would.
- Undo saves the removed food again as a new entry, so it also works offline.

## Data and privacy
- No new tables or columns. Undo uses the same save as adding a food.

## Edge cases
- Search checks each known word once per search, not once per food, so a typo search on the full list takes about 10 to 30 ms.
- Only the last removed food can be undone. Changing the day hides the note.

## Out of scope
- Paneer dishes waiting on label values (T-031).
- Changing the calories of a quick add.

## Tests
| Criterion | Test file |
|---|---|
| 1-3 | `src/food/search.test.ts` |
| 4-5 | `src/log/undoRemove.test.tsx` |
| 6 | `e2e/app.e2e.ts` |

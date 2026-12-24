# T-249: Ask index stays small as cards grow, then dish cards

Status: part built (index); dish cards waiting
Task: [T-249](../tasks/TASKS.md)

## Problem
Ask will grow past 10,000 cards. The first file every question reads must stay small, and no posting file may grow too big. After that, Ask can answer "how many calories in X" for the app's 3,300 Indian dishes, with the food log's own numbers.

## Acceptance criteria
1. Given a word in very many cards, like "calories", when the split index is built, then the word is cut into parts so no file grows too big.
2. Given a question, when it is asked, then only the index files for its words and their parts load.
3. Given the first file, when it is built, then it holds no list of card ids, and still finds the see-a-doctor card.
4. (Waiting) Given a dish in the app's recipes, when someone asks its calories, then Ask shows one serving's calories, protein, carbs and fat.

## Rules and reasons
- Dish numbers will come from `src/food/indian` recipes, so Ask and the food log agree.
- Dish cards wait because 2,485 of them made the first file 168 KB. The Ask answer took 620 ms on a slow phone, over the 400 ms limit. The word list must be split first.

## Data and privacy
No tables change.

## Edge cases
A part file that fails to load counts the word as unknown, the same as a missing file.

## Out of scope
Packaged food brands.

## Tests
| Criterion | Test file |
|---|---|
| 1 | `src/ask/askPack.test.tsx` (10) |
| 2 | `src/ask/askPack.test.tsx` (2) |
| 3 | `src/ask/askPack.test.tsx` (13) |

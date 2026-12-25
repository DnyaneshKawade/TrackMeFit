# T-249: Ask index stays small as cards grow, then dish cards

Status: built
Task: [T-249](../tasks/TASKS.md)

## Problem
Ask will grow past 10,000 cards. The first file every question reads must stay small, and no posting file may grow too big. After that, Ask can answer "how many calories in X" for the app's 3,300 Indian dishes, with the food log's own numbers.

## Acceptance criteria
1. Given a word in very many cards, like "calories", when the split index is built, then the word is cut into parts so no file grows too big.
2. Given a question, when it is asked, then only the index files for its words and their parts load.
3. Given the first file, when it is built, then it holds no list of card ids, and still finds the see-a-doctor card.
4. Given a dish in the app's recipes, when someone asks its calories, then Ask shows one serving's calories, protein, carbs and fat.
5. Given a plain question, when it is asked, then the word list never loads; a typo loads it once and is fixed.
6. Given a single food in the app's food list, when someone asks its calories, then Ask shows calories, protein, carbs and fat per 100 g.
7. Given an activity, when someone asks how much it burns, then Ask shows calories for 30 minutes at 60 kg and 80 kg.
8. Given an exercise in the app's list, when someone asks its muscles or a swap, then Ask names them from the list.
9. Given a muscle and a kind of kit, when someone asks for exercises, then Ask names the best ones from the list.
10. Given a dish cooked with oil, ghee or sugar, when someone asks for a lighter way, then Ask says how many calories half saves.
11. Given the most asked words, when the index is built, then every file they need is preloaded.

## Rules and reasons
- Dish numbers will come from `src/food/indian` recipes, so Ask and the food log agree.
- The word list moved out of the first file, so it is 1 KB. Each posting file keeps its own words' counts.
- Dish card answers are only numbers, so they are left out of search. Their questions still match.
- Files to preload are picked by everyday cards' words, not dish words.
- A dish card is skipped when a hand-written card already answers it.
- Burn = MET x kg x hours, with METs from the 2011 Compendium of Physical Activities.
- Cards are made by a script from the recipes. It and its skip list are in trackmefit-notes/ask-backup.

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
| 4 | `src/engine/ask.test.ts` (4, 10, 12) |
| 5 | `src/ask/askPack.test.tsx` (14) |
| 6 | `src/engine/ask.test.ts` (4, 10) and the probe of every card |
| 7 | the probe of every card; `src/engine/weeklyTip.test.ts` keeps them out of tips |
| 8 | the probe of every card |
| 9 | the probe of every card |
| 10 | the probe of every card |
| 11 | `src/ask/askPack.test.tsx` (15) and the speed check |
